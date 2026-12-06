"use client";

import { useLinkStatus } from "next/link";

export function CardPendingOverlay() {
  const { pending } = useLinkStatus();

  return (
    <>
      {pending && (
        <div
          className="arch-route-topbar"
          role="status"
          aria-live="polite"
          aria-label="Loading project page"
        />
      )}
      <div
        className={`arch-card-pending ${pending ? "is-pending" : ""}`}
        aria-hidden={!pending}
      >
        <span className="arch-spinner arch-spinner--light" aria-hidden="true" />
        <span className="arch-card-pending-text">Loading Project...</span>
      </div>
    </>
  );
}

interface InlineLinkSpinnerProps {
  tone?: "light" | "dark";
  pendingText?: string;
}

export function InlineLinkSpinner({
  tone = "light",
  pendingText = "Loading...",
}: InlineLinkSpinnerProps) {
  const { pending } = useLinkStatus();

  if (!pending) {
    return null;
  }

  return (
    <>
      <div
        className="arch-route-topbar"
        role="status"
        aria-live="polite"
        aria-label="Navigating to page"
      />
      <span className="arch-inline-pending">
        <span
          className={`arch-spinner ${
            tone === "light" ? "arch-spinner--light" : "arch-spinner--dark"
          }`}
          aria-hidden="true"
        />
        {pendingText ? <span>{pendingText}</span> : null}
      </span>
    </>
  );
}
