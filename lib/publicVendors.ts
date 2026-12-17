import { createClient } from '@supabase/supabase-js';
import type { VendorCategory } from './vendorFields';

function rpcClient(apiKey?: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    apiKey ? { global: { headers: { 'x-api-key': apiKey } } } : undefined
  );
}

interface Envelope<T> {
  is_success: boolean;
  message: string;
  status_code: number;
  data: T[];
}

export async function getVendorCategories(): Promise<VendorCategory[]> {
  const { data, error } = await rpcClient(process.env.NEXT_PUBLIC_IKSEZ_PUBLISHABLE_KEY).rpc('fn_get_website_vendor_categories');
  const result = data as Envelope<VendorCategory> | null;
  if (error || !result?.is_success) {
    console.error('[publicVendors] categories failed:', error?.message ?? result?.message);
    return [];
  }
  return result.data ?? [];
}

export async function createVendor(
  apiKey: string,
  categoryId: number,
  data: Record<string, string>
): Promise<Envelope<{ id: number; tenant_id: number; category: string }>> {
  const { data: envelope, error } = await rpcClient(apiKey).rpc('fn_create_website_vendor', {
    p_category_id: categoryId,
    p_data: data,
  });
  if (error) return { is_success: false, message: error.message, status_code: 500, data: [] };
  return envelope as Envelope<{ id: number; tenant_id: number; category: string }>;
}
