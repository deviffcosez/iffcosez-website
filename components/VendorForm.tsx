"use client";

import { FormEvent, useState } from "react";
import { buttonCls, errorCls, okCls } from "@/components/admin/emailStyles";
import { VendorFieldSections } from "@/components/vendor/VendorFieldSections";
import { cleanVendorData, vendorProblem, type VendorCategory } from "@/lib/vendorFields";

const SENT = "Thank you. Your registration has been received.";

export default function VendorForm({ categories }: { categories: VendorCategory[] }) {
  // Changing the key starts the form afresh, dropdowns included.
  const [formKey, setFormKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { category_id, fax_check, ...data } = Object.fromEntries(new FormData(form)) as Record<string, string>;
    // Honeypot filled in: a bot. Show success and send nothing.
    if (fax_check) {
      setFormKey((k) => k + 1);
      setFeedback({ type: "success", message: SENT });
      return;
    }

    // Catches what spans two fields (PAN and GSTIN, PIN and country).
    const problem = vendorProblem(cleanVendorData(data));
    if (problem) {
      setFeedback({ type: "error", message: problem });
      return;
    }

    setFeedback(null);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/vendors/", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": process.env.NEXT_PUBLIC_IKSEZ_PUBLISHABLE_KEY ?? "" },
        body: JSON.stringify({ category_id: Number(category_id), data }),
      });
      const result = (await response.json()) as { is_success?: boolean; message?: string };
      if (!response.ok || result.is_success === false) {
        throw new Error(result.message || "We could not send your registration. Please try again.");
      }
      setFormKey((k) => k + 1);
      setFeedback({ type: "success", message: SENT });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "We could not send your registration. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form key={formKey} className="vendor-form space-y-4" onSubmit={handleSubmit}>
      <input
        type="text"
        name="fax_check"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }}
      />
      <VendorFieldSections categories={categories} />

      <button className={buttonCls} type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending..." : "Submit registration"}
      </button>
      {feedback && (
        <p className={feedback.type === "success" ? okCls : errorCls} role="status" aria-live="polite">
          {feedback.message}
        </p>
      )}
    </form>
  );
}
