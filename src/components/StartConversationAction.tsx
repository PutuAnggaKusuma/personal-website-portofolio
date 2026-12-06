"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const WHATSAPP_URL =
  "https://wa.me/6283115392387?text=Hello%20Wikan%2C%20I%20would%20like%20to%20discuss%20an%20architectural%20or%20spatial%20design%20project.";
const EMAIL_ADDRESS = "Wikans@gmail.com";
const MAILTO_URL = `mailto:${EMAIL_ADDRESS}?subject=Project%20Inquiry%20-%20Wikan`;
const INSTAGRAM_URL = "https://www.instagram.com/at.maha";

export default function StartConversationAction() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  const clearCopyTimer = useCallback(() => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    clearCopyTimer();
    setOpen(false);
    setCopied(false);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, [clearCopyTimer]);

  useEffect(() => {
    return () => {
      clearCopyTimer();
    };
  }, [clearCopyTimer]);

  useEffect(() => {
    if (!open) return;

    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        handleClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, handleClose]);

  async function handleCopyEmail() {
    clearCopyTimer();

    try {
      await navigator.clipboard.writeText(EMAIL_ADDRESS);
      setCopied(true);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = EMAIL_ADDRESS;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
    }

    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2500);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="arch-bracket-link"
        onClick={() => setOpen(true)}
      >
        [ Start a Conversation ]
      </button>

      {open && (
        <div
          className="arch-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="conversation-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div className="arch-modal-panel">
            <div className="arch-modal-header">
              <div>
                <p className="arch-eyebrow">Direct Commission</p>
                <h2 id="conversation-modal-title" className="arch-modal-title">
                  Start a Conversation
                </h2>
              </div>

              <button
                ref={closeRef}
                type="button"
                className="arch-modal-close"
                onClick={handleClose}
                aria-label="Close contact dialog"
              >
                Close
              </button>
            </div>

            <p className="arch-modal-intro">
              Choose the channel that works best for your project brief, site
              location, or initial consultation.
            </p>

            <div className="arch-modal-actions">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="arch-modal-row"
              >
                <div>
                  <p className="arch-modal-row-label">01 / Fastest Response</p>
                  <p className="arch-modal-row-title">Chat via WhatsApp</p>
                  <p className="arch-modal-row-sub">+6283115392387</p>
                </div>
                <span className="arch-modal-row-cta">Open Chat</span>
              </a>

              <div className="arch-modal-row">
                <div>
                  <p className="arch-modal-row-label">02 / Project Briefs</p>
                  <p className="arch-modal-row-title">{EMAIL_ADDRESS}</p>
                  <p className="arch-modal-row-sub" aria-live="polite">
                    {copied
                      ? "Email address copied to clipboard."
                      : "Copy email or open your mail client."}
                  </p>
                </div>
                <div className="arch-modal-email-btns">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="arch-action-btn"
                  >
                    {copied ? "Copied" : "Copy Email"}
                  </button>
                  <a href={MAILTO_URL} className="arch-modal-secondary-link">
                    Open Mail App
                  </a>
                </div>
              </div>

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="arch-modal-row"
              >
                <div>
                  <p className="arch-modal-row-label">03 / Social &amp; Updates</p>
                  <p className="arch-modal-row-title">Message via Instagram</p>
                  <p className="arch-modal-row-sub">@at.maha</p>
                </div>
                <span className="arch-modal-row-cta">Open Profile</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
