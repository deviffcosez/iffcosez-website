import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import { VendorForm } from '@/components/admin/VendorForm';
import { getVendorCategories } from '@/lib/publicVendors';
import type { Vendor } from '@/lib/vendorFields';

export default async function EditVendorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const supabase = await createClient();

  const [{ data: vendors }, categories] = await Promise.all([
    callRpc<Vendor[]>(supabase, 'fn_get_website_vendors', { p_id: Number(id) }),
    getVendorCategories(),
  ]);
  const vendor = vendors?.[0];
  if (!vendor) notFound();

  return <VendorForm vendor={vendor} categories={categories} />;
}
