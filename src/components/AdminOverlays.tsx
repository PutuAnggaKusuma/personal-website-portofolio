"use client";

import { useEffect, useRef } from "react";

export interface AdminToastItem {
  id: number;
  type: "success" | "error";
  title: string;
  message: string;
}

interface AdminToastStackProps {
  toasts: AdminToastItem[];
  onDismiss: (id: number) => void;
}

export function AdminToastStack({ toasts, onDismiss }: AdminToastStackProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:top-6"
    >
      {toasts.map((toast) => {
        const isError = toast.type === "error";
        return (
          <div
            key={toast.id}
            role={isError ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 shadow-lg ${
              isError ? "border-red-200" : "border-emerald-200"
            }`}
          >
            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                isError
                  ? "bg-red-50 text-red-700"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {isError ? "!" : "✓"}
            </span>

            <div className="min-w-0 flex-1">
              <p
                className={`text-xs font-semibold uppercase tracking-wider ${
                  isError ? "text-red-700" : "text-emerald-700"
                }`}
              >
                {toast.title}
              </p>
              <p className="mt-1 text-sm leading-snug text-neutral-700">
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
}

export interface ConfirmDialogConfig {
  eyebrow: string;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone: "primary" | "danger";
  summaryRows?: Array<{ label: string; value: string }>;
  previewImageUrl?: string;
}

interface AdminConfirmModalProps {
  config: ConfirmDialogConfig | null;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function AdminConfirmModal({
  config,
  busy = false,
  onCancel,
  onConfirm,
}: AdminConfirmModalProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const isOpen = Boolean(config);

  useEffect(() => {
    if (isOpen) {
      cancelBtnRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) {
        onCancel();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, busy, onCancel]);

  if (!config) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
        <p
          className={`text-[11px] font-semibold uppercase tracking-wider ${
            config.tone === "danger" ? "text-red-700" : "text-neutral-500"
          }`}
        >
          {config.eyebrow}
        </p>

        <h3
          id="admin-confirm-title"
          className="mt-1.5 text-lg font-semibold text-neutral-900"
        >
          {config.title}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          {config.description}
        </p>

        {config.previewImageUrl && (
          <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
            <img
              src={config.previewImageUrl}
              alt="Preview konfirmasi"
              className="h-36 w-full object-cover"
            />
          </div>
        )}

        {config.summaryRows && config.summaryRows.length > 0 && (
          <dl className="mt-4 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-1 text-xs">
            {config.summaryRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <dt className="text-neutral-500">{row.label}</dt>
                <dd className="truncate font-medium text-neutral-900">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[40px] rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {config.cancelLabel ?? "Batal"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
              config.tone === "danger"
                ? "bg-red-600 hover:bg-red-700"
                : "bg-neutral-900 hover:bg-neutral-800"
            }`}
          >
            {busy ? "Memproses..." : config.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
