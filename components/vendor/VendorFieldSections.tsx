'use client';

import { Combobox } from '@buildframe/ui';
import { CollapsibleSection } from '@/components/admin/CollapsibleSection';
import { inputCls, labelCls } from '@/components/admin/emailStyles';
import { VENDOR_SECTIONS, type VendorCategory, type VendorField } from '@/lib/vendorFields';

// The vendor form's fields, shared by the website's registration page and
// Admin > Vendors so the two look and behave the same.

const Required = () => <span className="text-red-500">&nbsp;*</span>;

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
      ) : field.type === 'textarea' ? (
        <textarea id={id} name={field.key} rows={3} maxLength={500} defaultValue={value} className={inputCls} />
      ) : (
        <input
          id={id}
          name={field.key}
          type={field.type ?? 'text'}
          required={field.required}
          pattern={field.pattern}
          placeholder={field.hint}
          title={field.hint}
          maxLength={field.type === 'number' ? undefined : 200}
          min={field.type === 'number' ? 0 : undefined}
          max={field.type === 'number' ? 100 : undefined}
          step={field.type === 'number' ? 'any' : undefined}
          defaultValue={value}
          className={inputCls}
        />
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
