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
  // What an option reads as, where that differs from the stored value.
  optionLabels?: Record<string, string>;
  defaultValue?: string;
  // Stored in capitals (GSTIN, PAN, IFSC).
  upper?: boolean;
  pattern?: string;
  hint?: string;
}

const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda',
  'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas',
  'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize',
  'Benin', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil',
  'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cambodia',
  'Cameroon', 'Canada', 'Central African Republic', 'Chad', 'Chile', 'China',
  'Colombia', 'Comoros', 'Congo', 'Costa Rica', 'Croatia', 'Cuba',
  'Cyprus', 'Czechia', 'Democratic Republic of the Congo', 'Denmark', 'Djibouti', 'Dominica',
  'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea',
  'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'France',
  'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece',
  'Grenada', 'Guatemala', 'Guinea', 'Guinea-Bissau', 'Guyana', 'Haiti',
  'Honduras', 'Hong Kong', 'Hungary', 'Iceland', 'India', 'Indonesia',
  'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Ivory Coast',
  'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati',
  'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho',
  'Liberia', 'Libya', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Madagascar',
  'Malawi', 'Malaysia', 'Maldives', 'Mali', 'Malta', 'Marshall Islands',
  'Mauritania', 'Mauritius', 'Mexico', 'Micronesia', 'Moldova', 'Monaco',
  'Mongolia', 'Montenegro', 'Morocco', 'Mozambique', 'Myanmar', 'Namibia',
  'Nauru', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Niger',
  'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman', 'Pakistan',
  'Palau', 'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru',
  'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia',
  'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines', 'Samoa', 'San Marino',
  'Sao Tome and Principe', 'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone',
  'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia', 'South Africa',
  'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname',
  'Sweden', 'Switzerland', 'Syria', 'Taiwan', 'Tajikistan', 'Tanzania',
  'Thailand', 'Timor-Leste', 'Togo', 'Tonga', 'Trinidad and Tobago', 'Tunisia',
  'Turkey', 'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine', 'United Arab Emirates',
  'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City',
  'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe',
];

const CURRENCIES: Record<string, string> = {
  INR: 'INR - Indian Rupee',
  USD: 'USD - US Dollar',
  EUR: 'EUR - Euro',
  GBP: 'GBP - British Pound',
  AED: 'AED - UAE Dirham',
  AUD: 'AUD - Australian Dollar',
  BDT: 'BDT - Bangladeshi Taka',
  BHD: 'BHD - Bahraini Dinar',
  BRL: 'BRL - Brazilian Real',
  CAD: 'CAD - Canadian Dollar',
  CHF: 'CHF - Swiss Franc',
  CNY: 'CNY - Chinese Yuan',
  DKK: 'DKK - Danish Krone',
  EGP: 'EGP - Egyptian Pound',
  HKD: 'HKD - Hong Kong Dollar',
  IDR: 'IDR - Indonesian Rupiah',
  JPY: 'JPY - Japanese Yen',
  KRW: 'KRW - South Korean Won',
  KWD: 'KWD - Kuwaiti Dinar',
  LKR: 'LKR - Sri Lankan Rupee',
  MYR: 'MYR - Malaysian Ringgit',
  NOK: 'NOK - Norwegian Krone',
  NPR: 'NPR - Nepalese Rupee',
  NZD: 'NZD - New Zealand Dollar',
  OMR: 'OMR - Omani Rial',
  PHP: 'PHP - Philippine Peso',
  QAR: 'QAR - Qatari Riyal',
  RUB: 'RUB - Russian Ruble',
  SAR: 'SAR - Saudi Riyal',
  SEK: 'SEK - Swedish Krona',
  SGD: 'SGD - Singapore Dollar',
  THB: 'THB - Thai Baht',
  TRY: 'TRY - Turkish Lira',
  VND: 'VND - Vietnamese Dong',
  ZAR: 'ZAR - South African Rand',
};

export const VENDOR_SECTIONS: { title: string; fields: VendorField[] }[] = [
  {
    title: 'Vendor details',
    fields: [
      { key: 'vendor_name', label: 'Vendor Name', required: true },
      { key: 'company_name', label: 'Company Name' },
      { key: 'source_of_supply', label: 'Source Of Supply', hint: 'State you supply from' },
      { key: 'currency_code', label: 'Currency Code', defaultValue: 'INR', options: Object.keys(CURRENCIES), optionLabels: CURRENCIES },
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
      { key: 'billing_country', label: 'Billing Country', defaultValue: 'India', options: COUNTRIES },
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
