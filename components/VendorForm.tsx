"use client";

import { FormEvent, useState } from "react";
import { VENDOR_SECTIONS, type VendorCategory, type VendorField } from "@/lib/vendorFields";

const SENT = "Thank you. Your registration has been received.";

function Field({ field }: { field: VendorField }) {
  const id = `vf-${field.key}`;
  const common = { id, name: field.key, required: field.required, defaultValue: field.defaultValue };
  return (
    <div className="field">
      <label htmlFor={id}>
        {field.label}
        {field.required && <span className="required" aria-hidden="true">*</span>}
      </label>
      {field.options ? (
        <select {...common}>
          <option value="">Select</option>
          {field.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <textarea {...common} maxLength={500} />
      ) : (
        <input
          {...common}
          type={field.type ?? "text"}
          pattern={field.pattern}
          placeholder={field.hint}
          title={field.hint}
          maxLength={field.type === "number" ? undefined : 200}
          min={field.type === "number" ? 0 : undefined}
          max={field.type === "number" ? 100 : undefined}
          step={field.type === "number" ? "any" : undefined}
        />
      )}
    </div>
  );
}

export default function VendorForm({ categories }: { categories: VendorCategory[] }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;

    const { category_id, fax_check, ...data } = Object.fromEntries(new FormData(form)) as Record<string, string>;
    // Honeypot filled in: a bot. Show success and send nothing.
    if (fax_check) {
      form.reset();
      setFeedback({ type: "success", message: SENT });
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
      form.reset();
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
    <form className="form-grid" onSubmit={handleSubmit}>
      <input
        type="text"
        name="fax_check"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }}
      />
      <div className="field">
        <label htmlFor="vf-category">
          Vendor Category<span className="required" aria-hidden="true">*</span>
        </label>
        <select id="vf-category" name="category_id" required defaultValue="">
          <option value="" disabled>
            {categories.length ? "Select a category" : "Categories could not be loaded. Please refresh."}
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
      </div>

      {VENDOR_SECTIONS.map((section) => (
        <fieldset className="form-group" key={section.title}>
          <legend>{section.title}</legend>
          <div className="form-row">
            {section.fields.map((field) => (
              <Field field={field} key={field.key} />
            ))}
          </div>
        </fieldset>
      ))}

      <div>
        <button className="btn btn--brand btn--lg" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Sending..." : "Submit registration"}
        </button>
      </div>
      {feedback && (
        <p className={`form-feedback form-feedback--${feedback.type}`} role="status" aria-live="polite">
          {feedback.message}
        </p>
      )}
    </form>
  );
}
