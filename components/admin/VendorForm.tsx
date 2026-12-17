'use client';

import { Combobox } from '@buildframe/ui';
import { useActionState, useState, useTransition } from 'react';
import { Store, Loader2, Trash2 } from 'lucide-react';
import { deleteVendor, saveVendor } from '@/app/admin/(protected)/vendors/actions';
import { VENDOR_SECTIONS, type Vendor, type VendorCategory, type VendorField } from '@/lib/vendorFields';
import { AdminPageHeader } from './AdminPageHeader';
import { CollapsibleSection } from './CollapsibleSection';
import { submitWithoutReset } from './submitWithoutReset';
import { buttonCls, errorCls, inputCls, labelCls, okCls } from './emailStyles';

const FORM_ID = 'vendor-form';

function Field({ field, value = '' }: { field: VendorField; value?: string }) {
  return (
    <div className={field.type === 'textarea' ? 'sm:col-span-2' : undefined}>
      <label className={labelCls} htmlFor={field.key}>
        {field.label}
        {field.required && ' *'}
      </label>
      {field.options ? (
        <Combobox
          id={field.key}
          name={field.key}
          defaultValue={value}
          emptyLabel="Not set"
          options={field.options.map((o) => ({ value: o, label: o }))}
        />
      ) : field.type === 'textarea' ? (
        <textarea id={field.key} name={field.key} rows={3} defaultValue={value} className={inputCls} />
      ) : (
        <input
          id={field.key}
          name={field.key}
          type={field.type ?? 'text'}
          step={field.type === 'number' ? 'any' : undefined}
          required={field.required}
          defaultValue={value}
          className={inputCls}
        />
      )}
    </div>
  );
}

export function VendorForm({ vendor, categories }: { vendor: Vendor; categories: VendorCategory[] }) {
  const [state, formAction, pending] = useActionState(saveVendor, { error: null });
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const remove = () => {
    if (!window.confirm(`Delete ${vendor.fields.vendor_name}?`)) return;
    startDelete(async () => setDeleteError((await deleteVendor(vendor.id))?.error ?? null));
  };

  return (
    <>
      <AdminPageHeader
        icon={<Store className="w-4 h-4" />}
        title={vendor.fields.vendor_name}
        subtitle={`Vendor #${vendor.id} · ${vendor.category}`}
        action={
          <>
            <button
              type="button"
              onClick={remove}
              disabled={deleting}
              aria-label="Delete vendor"
              title="Delete vendor"
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-red-500 disabled:opacity-60"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button type="submit" form={FORM_ID} disabled={pending} className={buttonCls}>
              {pending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {pending ? 'Saving…' : 'Save Changes'}
            </button>
          </>
        }
      />

      <div className="px-4 sm:px-6 py-6">
        <form id={FORM_ID} onSubmit={submitWithoutReset(formAction)} className="space-y-4">
          <input type="hidden" name="id" defaultValue={vendor.id} />
          {(state.error || deleteError) && <p className={errorCls}>{state.error || deleteError}</p>}
          {state.message && !pending && <p className={okCls}>{state.message}</p>}

          <CollapsibleSection title="Category">
            <Combobox
              id="category_id"
              name="category_id"
              defaultValue={String(vendor.category_id)}
              options={categories.map((c) => ({ value: String(c.id), label: `${c.name} (${c.code})` }))}
            />
          </CollapsibleSection>

          {VENDOR_SECTIONS.map((section) => (
            <CollapsibleSection title={section.title} key={section.title}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {section.fields.map((field) => (
                  <Field field={field} value={vendor.fields[field.key]} key={field.key} />
                ))}
              </div>
            </CollapsibleSection>
          ))}
        </form>
      </div>
    </>
  );
}
