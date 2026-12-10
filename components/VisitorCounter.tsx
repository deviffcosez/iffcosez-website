"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";

const COUNTED_KEY = "iksez_visitor_counted";

// Footer "Visitors" count. A browser is counted once (remembered in
// localStorage); every later visit just reads the total. Hidden until the
// total loads, and skipped on localhost so dev browsing doesn't inflate it.
export default function VisitorCounter() {
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    let counted = false;
    try {
      counted = window.localStorage.getItem(COUNTED_KEY) === "1";
    } catch {}
    const isNew = !counted && !local;

    fetch("/api/visitors/", { method: isNew ? "POST" : "GET" })
      .then((res) => res.json())
      .then((json: { total: number | null }) => {
        if (typeof json.total !== "number") return;
        setTotal(json.total);
        if (isNew) {
          try {
            window.localStorage.setItem(COUNTED_KEY, "1");
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  if (total === null) return null;
  const digits = String(total).split("");
  return (
    <div className="footer__visitors">
      <div className="footer__visitors-head">
        <span className="footer__visitors-icon" aria-hidden="true"><Users size={18} /></span>
        <span className="footer__visitors-label">Visitors</span>
      </div>
      <div className="footer__visitors-count" role="img" aria-label={`${total} visitors`}>
        {digits.map((d, i) => (
          <span key={i} aria-hidden="true">{d}</span>
        ))}
      </div>
      <p className="footer__visitors-since">Since December 2026</p>
    </div>
  );
}
