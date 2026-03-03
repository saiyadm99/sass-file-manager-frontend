"use client";

import React, { createContext, useContext, useMemo, useRef, useState } from "react";

type ToastType = "success" | "error" | "info" | "warning";

type Toast = {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  timeoutMs?: number;
};

type ConfirmOptions = {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
};

type PromptOptions = {
  title?: string;
  message: string;
  initialValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  validate?: (value: string) => string | null; // return error string if invalid
};

type UIContextValue = {
  toast: (t: Omit<Toast, "id">) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  prompt: (opts: PromptOptions) => Promise<string | null>;
};

const UIContext = createContext<UIContextValue | null>(null);

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used inside UIProvider");
  return ctx;
}

function cls(...xs: Array<string | false | undefined | null>) {
  return xs.filter(Boolean).join(" ");
}

function ToastItem({ t, onClose }: { t: Toast; onClose: () => void }) {
  const color =
    t.type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : t.type === "error"
      ? "border-rose-200 bg-rose-50 text-rose-900"
      : t.type === "warning"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-sky-200 bg-sky-50 text-sky-900";

  return (
    <div className={cls("rounded-2xl border p-3 shadow-sm", color)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          {t.title ? <div className="text-sm font-semibold">{t.title}</div> : null}
          <div className="text-sm">{t.message}</div>
        </div>
        <button
          className="rounded-lg px-2 py-1 text-sm hover:bg-black/5"
          onClick={onClose}
          aria-label="Close toast"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

function ModalShell({
  open,
  title,
  children
}: {
  open: boolean;
  title?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div className="relative w-full max-w-md rounded-3xl border border-white/20 bg-white p-5 shadow-xl">
        {title ? <div className="text-lg font-semibold">{title}</div> : null}
        <div className={title ? "mt-3" : ""}>{children}</div>
      </div>
    </div>
  );
}

export function UIProvider({ children }: { children: React.ReactNode }) {
  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Confirm state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmResolverRef = useRef<((v: boolean) => void) | null>(null);
  const [confirmOpts, setConfirmOpts] = useState<ConfirmOptions | null>(null);

  // Prompt state
  const [promptOpen, setPromptOpen] = useState(false);
  const promptResolverRef = useRef<((v: string | null) => void) | null>(null);
  const [promptOpts, setPromptOpts] = useState<PromptOptions | null>(null);
  const [promptValue, setPromptValue] = useState("");
  const [promptError, setPromptError] = useState<string | null>(null);

  const api = useMemo<UIContextValue>(() => {
    return {
      toast: (t) => {
        const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
        const toast: Toast = { id, timeoutMs: 3500, ...t };
        setToasts((prev) => [toast, ...prev]);

        const timeout = toast.timeoutMs ?? 3500;
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((x) => x.id !== id));
        }, timeout);
      },

      confirm: (opts) =>
        new Promise<boolean>((resolve) => {
          confirmResolverRef.current = resolve;
          setConfirmOpts({
            title: opts.title ?? "Confirm",
            message: opts.message,
            confirmText: opts.confirmText ?? (opts.danger ? "Delete" : "Confirm"),
            cancelText: opts.cancelText ?? "Cancel",
            danger: opts.danger ?? false
          });
          setConfirmOpen(true);
        }),

      prompt: (opts) =>
        new Promise<string | null>((resolve) => {
          promptResolverRef.current = resolve;
          setPromptOpts({
            title: opts.title ?? "Enter value",
            message: opts.message,
            initialValue: opts.initialValue ?? "",
            placeholder: opts.placeholder ?? "",
            confirmText: opts.confirmText ?? "Save",
            cancelText: opts.cancelText ?? "Cancel",
            danger: opts.danger ?? false,
            validate: opts.validate
          });
          setPromptValue(opts.initialValue ?? "");
          setPromptError(null);
          setPromptOpen(true);
        })
    };
  }, []);

  return (
    <UIContext.Provider value={api}>
      {children}

      {/* Toast stack */}
      <div className="fixed right-4 top-4 z-[70] flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map((t) => (
          <ToastItem
            key={t.id}
            t={t}
            onClose={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
          />
        ))}
      </div>

      {/* Confirm modal */}
      <ModalShell open={confirmOpen} title={confirmOpts?.title}>
        <div className="text-sm text-neutral-700">{confirmOpts?.message}</div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            className="rounded-xl border px-4 py-2 text-sm hover:bg-neutral-50"
            onClick={() => {
              setConfirmOpen(false);
              confirmResolverRef.current?.(false);
              confirmResolverRef.current = null;
            }}
          >
            {confirmOpts?.cancelText ?? "Cancel"}
          </button>

          <button
            className={cls(
              "rounded-xl px-4 py-2 text-sm text-white",
              confirmOpts?.danger ? "bg-rose-600 hover:bg-rose-700" : "bg-black hover:bg-neutral-800"
            )}
            onClick={() => {
              setConfirmOpen(false);
              confirmResolverRef.current?.(true);
              confirmResolverRef.current = null;
            }}
          >
            {confirmOpts?.confirmText ?? "Confirm"}
          </button>
        </div>
      </ModalShell>

      {/* Prompt modal */}
      <ModalShell open={promptOpen} title={promptOpts?.title}>
        <div className="text-sm text-neutral-700">{promptOpts?.message}</div>

        <div className="mt-3">
          <input
            className={cls(
              "w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2",
              promptError ? "border-rose-300 focus:ring-rose-100" : "focus:ring-neutral-200"
            )}
            value={promptValue}
            placeholder={promptOpts?.placeholder}
            onChange={(e) => {
              setPromptValue(e.target.value);
              setPromptError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const val = promptValue.trim();
                const err = promptOpts?.validate ? promptOpts.validate(val) : null;
                if (err) {
                  setPromptError(err);
                  return;
                }
                setPromptOpen(false);
                promptResolverRef.current?.(val.length ? val : null);
                promptResolverRef.current = null;
              }
            }}
          />
          {promptError ? <div className="mt-2 text-xs text-rose-700">{promptError}</div> : null}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            className="rounded-xl border px-4 py-2 text-sm hover:bg-neutral-50"
            onClick={() => {
              setPromptOpen(false);
              promptResolverRef.current?.(null);
              promptResolverRef.current = null;
            }}
          >
            {promptOpts?.cancelText ?? "Cancel"}
          </button>

          <button
            className={cls(
              "rounded-xl px-4 py-2 text-sm text-white",
              promptOpts?.danger ? "bg-rose-600 hover:bg-rose-700" : "bg-black hover:bg-neutral-800"
            )}
            onClick={() => {
              const val = promptValue.trim();
              const err = promptOpts?.validate ? promptOpts.validate(val) : null;
              if (err) {
                setPromptError(err);
                return;
              }
              setPromptOpen(false);
              promptResolverRef.current?.(val.length ? val : null);
              promptResolverRef.current = null;
            }}
          >
            {promptOpts?.confirmText ?? "Save"}
          </button>
        </div>
      </ModalShell>
    </UIContext.Provider>
  );
}