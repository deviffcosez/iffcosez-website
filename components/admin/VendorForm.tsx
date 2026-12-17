'use client';

import { useActionState, useState, useTransition } from 'react';
import { Store, Loader2, Trash2 } from 'lucide-react';
import { deleteVendor, saveVendor } from '@/app/admin/(protected)/vendors/actions';
import { VendorFieldSections } from '@/components/vendor/VendorFieldSections';
import type { Vendor, VendorCategory } from '@/lib/vendorFields';
import { AdminPageHeader } from './AdminPageHeader';
import { ConfirmDialog } from './ConfirmDialog';
import { submitWithoutReset } from './submitWithoutReset';
import { buttonCls, errorCls, okCls } from './emailStyles';

const FORM_ID = 'vendor-form';

export function VendorForm({ vendor, categories }: { vendor: Vendor; categories: VendorCategory[] }) {
  const [state, formAction, pending] = useActionState(saveVendor, { error: null });
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const remove = () => {
    startDelete(async () => {
      setDeleteError((await deleteVendor(vendor.id))?.error ?? null);
      setConfirmOpen(false);
    });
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
              onClick={() => setConfirmOpen(true)}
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

          <VendorFieldSections categories={categories} categoryId={vendor.category_id} values={vendor.fields} />
        </form>
      </div>

      {confirmOpen && (
        <ConfirmDialog
          title="Delete this vendor?"
          message={`${vendor.fields.vendor_name} will be removed from the vendors list. It cannot be restored from this panel.`}
          confirmLabel="Delete Vendor"
          pending={deleting}
          onConfirm={remove}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
}
