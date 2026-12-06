"use client";

import { useEffect } from "react";

export default function HashScrollRestore() {
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;

    const target = document.getElementById(hash);
    if (target) {
      target.scrollIntoView({ behavior: "auto" });
    }
  }, []);

  return null;
}
