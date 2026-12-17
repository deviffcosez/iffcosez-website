// The vendor master template, one entry per column (S. No is the row id and
// Vendor Category is a column of its own). Shared by the public registration
// form, POST /api/vendors and the admin screens. Each key is a column of
// website_vendors: a new field needs a column and the vendor functions updated.
export interface VendorField {
  key: string;
  label: string;
  type?: 'email' | 'tel' | 'url' | 'number' | 'textarea';
  required?: boolean;
  options?: readonly string[];
  defaultValue?: string;
  // Stored in capitals (GSTIN, PAN, IFSC).
  upper?: boolean;
  pattern?: string;
  hint?: string;
}

export const VENDOR_SECTIONS: { title: string; fields: VendorField[] }[] = [
  {
    title: 'Vendor details',
    fields: [
      { key: 'vendor_name', label: 'Vendor Name', required: true },
      { key: 'company_name', label: 'Company Name' },
      { key: 'source_of_supply', label: 'Source Of Supply', hint: 'State you supply from' },
      { key: 'currency_code', label: 'Currency Code', defaultValue: 'INR', upper: true },
      { key: 'website', label: 'Website' },
    ],
  },
  {
    title: 'Contact person',
    fields: [
      { key: 'salutation', label: 'Salutation', options: ['Mr.', 'Mrs.', 'Ms.', 'Dr.'] },
      { key: 'first_name', label: 'First Name', required: true },
      { key: 'last_name', label: 'Last Name' },
      { key: 'email', label: 'Email ID', type: 'email', required: true },
      { key: 'phone', label: 'Phone', type: 'tel' },
      { key: 'mobile_phone', label: 'Mobile Phone', type: 'tel', required: true },
    ],
  },
  {
    title: 'Tax details',
    fields: [
      {
        key: 'gst_treatment',
        label: 'GST Treatment',
        options: [
          'Registered Business - Regular',
          'Registered Business - Composition',
          'Unregistered Business',
          'Consumer',
          'Overseas',
          'Special Economic Zone',
          'Deemed Export',
        ],
      },
      { key: 'gstin', label: 'GSTIN', upper: true, pattern: '[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][0-9A-Za-z]{3}', hint: '15 characters' },
      { key: 'pan', label: 'PAN Number', upper: true, pattern: '[A-Za-z]{5}[0-9]{4}[A-Za-z]', hint: 'e.g. ABCDE1234F' },
      { key: 'tds_name', label: 'TDS Name' },
      { key: 'tds_section_code', label: 'TDS Section Code' },
      { key: 'tds_percentage', label: 'TDS Percentage', type: 'number' },
    ],
  },
  {
    title: 'Billing address',
    fields: [
      { key: 'billing_attention', label: 'Billing Attention' },
      { key: 'billing_address', label: 'Billing Address', type: 'textarea' },
      { key: 'billing_street2', label: 'Billing Street 2' },
      { key: 'billing_city', label: 'Billing City' },
      { key: 'billing_state', label: 'Billing State' },
      { key: 'billing_country', label: 'Billing Country', defaultValue: 'India' },
      { key: 'billing_code', label: 'Billing Code (PIN)' },
      { key: 'billing_phone', label: 'Billing Phone', type: 'tel' },
      { key: 'billing_fax', label: 'Billing Fax' },
    ],
  },
  {
    title: 'Bank details',
    fields: [
      { key: 'bank_name', label: 'Bank Name' },
      { key: 'bank_account_number', label: 'Bank Account Number', pattern: '[0-9A-Za-z]{6,34}' },
      { key: 'beneficiary', label: 'Beneficiary' },
      { key: 'ifsc', label: 'IFSC Number', upper: true, pattern: '[A-Za-z]{4}0[0-9A-Za-z]{6}', hint: 'e.g. SBIN0001234' },
    ],
  },
  {
    title: 'MSME registration',
    fields: [
      { key: 'msme_number', label: 'MSME Registration Number', upper: true },
      { key: 'msme_type', label: 'MSME Registration Type', options: ['Micro', 'Small', 'Medium'] },
    ],
  },
];

export const VENDOR_FIELDS = VENDOR_SECTIONS.flatMap((s) => s.fields);

export interface VendorCategory {
  id: number;
  code: string;
  name: string;
}

export interface Vendor {
  id: number;
  category_id: number;
  category: string;
  category_code: string;
  // The filled-in template fields, by column name.
  fields: Record<string, string>;
  // Reserved for future custom fields.
  data: Record<string, unknown>;
  created_at: string;
  updated_at: string | null;
}

// Keeps the known, filled-in fields; anything else sent is dropped.
export function cleanVendorData(source: Record<string, unknown>): Record<string, string> {
  const data: Record<string, string> = {};
  for (const field of VENDOR_FIELDS) {
    const value = source[field.key];
    if (typeof value !== 'string' || !value.trim()) continue;
    data[field.key] = field.upper ? value.trim().toUpperCase() : value.trim();
  }
  return data;
}

// The first problem with the values, or null. The browser checks the same
// rules; this covers posts that skip the form.
export function vendorProblem(data: Record<string, string>): string | null {
  for (const field of VENDOR_FIELDS) {
    const value = data[field.key];
    if (!value) {
      if (field.required) return `${field.label} is required`;
      continue;
    }
    if (value.length > (field.type === 'textarea' ? 500 : 200)) return `${field.label} is too long`;
    if (field.pattern && !new RegExp(`^(?:${field.pattern})$`).test(value)) return `${field.label} is not valid`;
    if (field.options && !field.options.includes(value)) return `${field.label} is not valid`;
    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `${field.label} is not valid`;
    if (field.type === 'number' && !(Number(value) >= 0 && Number(value) <= 100)) return `${field.label} must be 0 to 100`;
  }
  return null;
}
