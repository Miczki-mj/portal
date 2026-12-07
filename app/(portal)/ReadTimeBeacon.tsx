"use client";

import { useEffect, useRef } from "react";

/**
 * Lekki pomiar czasu czytania (prompt.md pkt 19 — "Czas czytania") bez
 * żadnego dodatkowego śledzenia: tylko sekundy spędzone na stronie,
 * wysyłane raz, przy jej opuszczeniu, przez `navigator.sendBeacon`.
 */
export function ReadTimeBeacon({ articleId, sessionId }: { articleId: number; sessionId: string }) {
  const startedAtRef = useRef<number | null>(null);
  const sentRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();

    function sendBeacon() {
      if (sentRef.current || startedAtRef.current === null) return;
      sentRef.current = true;

      const seconds = Math.round((Date.now() - startedAtRef.current) / 1000);
      if (seconds < 2) return; // odfiltrowuje przypadkowe odwiedziny bez realnego czytania

      const payload = JSON.stringify({ articleId, sessionId, seconds });
      navigator.sendBeacon?.("/api/analytics/read-time", new Blob([payload], { type: "application/json" }));
    }

    document.addEventListener("pagehide", sendBeacon);
    return () => {
      document.removeEventListener("pagehide", sendBeacon);
      sendBeacon();
    };
  }, [articleId, sessionId]);

  return null;
}
