'use client';

import { Combobox } from '@buildframe/ui';
import { useEffect, useRef, useState } from 'react';
import { CollapsibleSection } from '@/components/admin/CollapsibleSection';
import { inputCls, labelCls } from '@/components/admin/emailStyles';
import { VENDOR_SECTIONS, fieldProblem, maxLengthOf, type VendorCategory, type VendorField } from '@/lib/vendorFields';

// The vendor form's fields, shared by the website's registration page and
// Admin > Vendors so the two look and behave the same.

const Required = () => <span className="text-red-500">&nbsp;*</span>;

// A typed field, checked as the person leaves it. setCustomValidity makes the
// form refuse to submit while the value is wrong.
function TextField({ field, id, value }: { field: VendorField; id: string; value: string }) {
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  const check = () => {
    const input = ref.current;
    if (!input) return null;
    // A number input reports "" for text it cannot read.
    const problem = input.validity.badInput ? `${field.label} must be a number` : fieldProblem(field, input.value);
    input.setCustomValidity(problem ?? '');
    return problem;
  };
  // A saved value may predate a rule.
  useEffect(() => {
    check();
  });

  const props = {
    ref,
    id,
    name: field.key,
    required: field.required,
    placeholder: field.hint,
    defaultValue: value,
    className: `${inputCls}${error ? ' border-red-500!' : ''}`,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
    onBlur: () => setError(check()),
    // While typing, only take an error away; do not nag halfway through.
    onChange: () => {
      if (!check()) setError(null);
    },
    onInvalid: () => setError(check()),
  };

  return (
    <>
      {field.type === 'textarea' ? (
        <textarea {...props} rows={3} maxLength={maxLengthOf(field)} />
      ) : (
        <input
          {...props}
          type={field.type ?? 'text'}
          inputMode={field.key === 'website' ? 'url' : undefined}
          maxLength={field.type === 'number' ? undefined : maxLengthOf(field)}
          min={field.type === 'number' ? 0 : undefined}
          max={field.type === 'number' ? 100 : undefined}
          step={field.type === 'number' ? 'any' : undefined}
        />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-500">
          {error}
        </p>
      )}
    </>
  );
}

function Field({ field, value }: { field: VendorField; value: string }) {
  const id = `vf-${field.key}`;
  return (
    <div className={field.type === 'textarea' ? 'sm:col-span-2' : 'min-w-0'}>
      <label className={labelCls} htmlFor={id}>
        {field.label}
        {field.required && <Required />}
      </label>
      {field.options ? (
        <Combobox
          id={id}
          name={field.key}
          defaultValue={value}
          required={field.required}
          emptyLabel="Not set"
          options={field.options.map((o) => ({ value: o, label: field.optionLabels?.[o] ?? o }))}
        />
      ) : (
        <TextField field={field} id={id} value={value} />
      )}
    </div>
  );
}

export function VendorFieldSections({
  categories,
  categoryId,
  values,
}: {
  categories: VendorCategory[];
  categoryId?: number;
  // Omitted for a new registration, which starts from each field's default.
  values?: Record<string, string>;
}) {
  return (
    <>
      <CollapsibleSection title="Category">
        <label className={labelCls} htmlFor="category_id">
          Vendor Category
          <Required />
        </label>
        <Combobox
          id="category_id"
          name="category_id"
          required
          defaultValue={categoryId ? String(categoryId) : ''}
          placeholder={categories.length ? 'Type to search categories' : 'Categories could not be loaded. Please refresh.'}
          options={categories.map((c) => ({ value: String(c.id), label: `${c.name} (${c.code})` }))}
        />
      </CollapsibleSection>

      {VENDOR_SECTIONS.map((section) => (
        <CollapsibleSection title={section.title} key={section.title}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {section.fields.map((field) => (
              <Field field={field} value={values ? (values[field.key] ?? '') : (field.defaultValue ?? '')} key={field.key} />
            ))}
          </div>
        </CollapsibleSection>
      ))}
    </>
  );
}
