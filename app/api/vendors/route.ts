import { after, NextRequest, NextResponse } from 'next/server';
import { sendEventEmail } from '@/lib/email/send';
import { createVendor } from '@/lib/publicVendors';
import { cleanVendorData, vendorProblem } from '@/lib/vendorFields';

export const dynamic = 'force-dynamic';

const fail = (message: string, status: number) =>
  NextResponse.json({ is_success: false, message, status_code: status, data: [] }, { status });

// Public vendor registration, posted by /vendor-registration/. Write-only, and
// like /api/leads it needs the tenant's publishable key in x-api-key.
export async function POST(request: NextRequest) {
  const apiKey = request.headers.get('x-api-key');
  if (!apiKey) return fail('x-api-key header is required', 401);

  let body: { category_id?: unknown; data?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail('Invalid JSON body', 400);
  }

  const data = cleanVendorData((body?.data ?? {}) as Record<string, unknown>);
  const categoryId = Number(body?.category_id);
  if (!Number.isInteger(categoryId) || categoryId <= 0) return fail('Choose a vendor category', 400);
  const problem = vendorProblem(data);
  if (problem) return fail(problem, 400);

  const result = await createVendor(apiKey, categoryId, data);

  const row = result.is_success ? result.data[0] : undefined;
  if (row) {
    // PAN, bank and tax details stay out of the mail; they are read in Admin.
    const values: Record<string, string> = {
      vendor_name: data.vendor_name,
      company_name: data.company_name ?? '',
      category: row.category,
      first_name: data.first_name,
      last_name: data.last_name ?? '',
      email: data.email,
      mobile: data.mobile_phone,
      city: data.billing_city ?? '',
      state: data.billing_state ?? '',
    };
    for (const key of Object.keys(values)) if (!values[key]) delete values[key];
    after(() => sendEventEmail('vendor.created', row.tenant_id, values, row.id));
  }

  return NextResponse.json(
    { is_success: result.is_success, message: result.message, status_code: result.status_code, data: [] },
    { status: result.status_code || 200 }
  );
}
