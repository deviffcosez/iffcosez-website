import { Store } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { VendorListTable } from '@/components/admin/VendorListTable';
import { errorCls } from '@/components/admin/emailStyles';
import type { Vendor } from '@/lib/vendorFields';

export default async function AdminVendorsPage() {
  const supabase = await createClient();
  const { data: vendors, error } = await callRpc<Vendor[]>(supabase, 'fn_get_website_vendors');

  return (
    <>
      <AdminPageHeader
        icon={<Store className="w-4 h-4" />}
        title="Vendors"
        subtitle="Registrations from the website's Vendor Registration page."
      />
      <div className="px-3 sm:px-4 py-4">
        {error ? <p className={errorCls}>{error}</p> : <VendorListTable vendors={vendors ?? []} />}
      </div>
    </>
  );
}
