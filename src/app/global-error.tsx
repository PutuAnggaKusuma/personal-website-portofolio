"use client";

import Link from "next/link";
import { useEffect } from "react";
import WikanMark from "@/components/WikanMark";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
      ? (error as { digest: string }).digest
      : null;

  return (
    <html lang="en">
      <head>
        <title>500 | Wikan Architecture</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FFFFFF",
          color: "#111111",
          fontFamily:
            '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <header
          style={{
            borderBottom: "1px solid #E5E3DE",
            padding: "14px clamp(20px, 4vw, 56px)",
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              minHeight: "44px",
              textDecoration: "none",
              color: "#111111",
              fontSize: "13px",
              fontWeight: 500,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            <WikanMark tone="dark" size={28} />
            <span>Wikan</span>
          </Link>
        </header>

        <main
          style={{
            width: "100%",
            maxWidth: "1440px",
            marginInline: "auto",
            padding: "64px clamp(20px, 4vw, 56px)",
            boxSizing: "border-box",
          }}
        >
          <div
            role="alert"
            style={{
              position: "relative",
              maxWidth: "672px",
              borderTop: "1px solid #111111",
              paddingTop: "40px",
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: "11px",
                fontWeight: 500,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#8F4A2E",
              }}
            >
              500 / System Error
            </p>
            <h1
              style={{
                margin: "16px 0 0",
                fontSize: "clamp(2rem, 4.5vw, 3.35rem)",
                fontWeight: 400,
                lineHeight: 1.1,
                letterSpacing: "-0.025em",
                color: "#111111",
              }}
            >
              Something interrupted the application.
            </h1>
            <p
              style={{
                margin: "20px 0 0",
                maxWidth: "54ch",
                fontSize: "15px",
                lineHeight: 1.65,
                color: "#595959",
              }}
            >
              A critical error prevented this view from loading. You can try
              reloading or return to the homepage.
            </p>
            {digest && (
              <p
                style={{
                  margin: "12px 0 0",
                  fontSize: "12px",
                  color: "#595959",
                }}
              >
                Reference ID: <code>{digest}</code>
              </p>
            )}
            <div
              style={{
                marginTop: "32px",
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <button
                type="button"
                onClick={() => retry()}
                style={{
                  minHeight: "44px",
                  padding: "0 24px",
                  border: "1px solid #111111",
                  backgroundColor: "#111111",
                  color: "#FFFFFF",
                  fontSize: "12px",
                  fontWeight: 500,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                [ Try Again ]
              </button>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: "44px",
                  padding: "0 24px",
                  border: "1px solid #111111",
                  backgroundColor: "transparent",
                  color: "#111111",
                  fontSize: "12px",
                  fontWeight: 500,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  textDecoration: "none",
                }}
              >
                Return Home
              </Link>
            </div>
          </div>
        </main>

        <footer
          style={{
            borderTop: "1px solid #E5E3DE",
            padding: "24px clamp(20px, 4vw, 56px)",
            fontSize: "12px",
            color: "#595959",
          }}
        >
          Wikan Architecture
        </footer>
      </body>
    </html>
  );
}
