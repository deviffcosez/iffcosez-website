"use client";

import { useEffect, useState } from "react";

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
  return (
    <p className="footer__visitors mb-0">
      Visitors: <strong>{total.toLocaleString("en-IN")}</strong> <span>(since December 2026)</span>
    </p>
  );
}
