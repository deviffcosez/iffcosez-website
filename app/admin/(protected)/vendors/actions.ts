'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import { cleanVendorData, vendorProblem } from '@/lib/vendorFields';

export async function saveVendor(
  _prevState: { error: string | null; message?: string },
  formData: FormData
): Promise<{ error: string | null; message?: string }> {
  const data = cleanVendorData(Object.fromEntries(formData));
  const problem = vendorProblem(data);
  if (problem) return { error: problem };

  const supabase = await createClient();
  const { error } = await callRpc(supabase, 'fn_save_website_vendor', {
    p_id: Number(formData.get('id')),
    p_category_id: Number(formData.get('category_id')) || null,
    p_data: data,
  });
  if (error) return { error };

  revalidatePath('/admin/vendors', 'layout');
  return { error: null, message: 'Vendor saved' };
}

export async function deleteVendor(id: number): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { error } = await callRpc(supabase, 'fn_delete_website_vendor', { p_id: id });
  if (error) return { error };
  revalidatePath('/admin/vendors');
  redirect('/admin/vendors/');
}
