// The vendor master template, one entry per column (S. No is the row id and
// Vendor Category is a column of its own). Shared by the public registration
// form, POST /api/vendors and the admin screens. Each key is a column of
// website_vendors: a new field needs a column and the vendor functions updated.
interface Rule {
  test: (value: string) => boolean;
  message: string;
}

const matches = (pattern: RegExp, message: string): Rule => ({ test: (v) => pattern.test(v), message });

// Digits with the usual separators; `min` to 15 digits, as in E.164.
const phone = (min: number): Rule => ({
  test: (v) => /^\+?[\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= min && v.replace(/\D/g, '').length <= 15,
  message: `must be ${min} to 15 digits (spaces, +, - and brackets allowed)`,
});

const personName = matches(/^\p{L}[\p{L}\p{M} .'-]*$/u, "can only have letters, spaces, . ' and -");
const placeName = matches(/^\p{L}[\p{L}\p{M} .'()&-]*$/u, 'can only have letters and spaces');
const businessName: Rule = { test: (v) => v.length >= 2 && /\p{L}/u.test(v), message: 'must be at least 2 characters and include a letter' };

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
  // Format check, and what to say when it fails. See fieldProblem.
  rule?: Rule;
  maxLength?: number;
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
      { key: 'vendor_name', rule: businessName, label: 'Vendor Name', required: true },
      { key: 'company_name', rule: businessName, label: 'Company Name' },
      { key: 'source_of_supply', rule: placeName, maxLength: 60, label: 'Source Of Supply', hint: 'State you supply from' },
      { key: 'currency_code', label: 'Currency Code', defaultValue: 'INR', options: Object.keys(CURRENCIES), optionLabels: CURRENCIES },
      { key: 'website', rule: matches(/^(https?:\/\/)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(:\d{2,5})?([/?#]\S*)?$/i, 'must be a web address such as www.company.com'), label: 'Website' },
    ],
  },
  {
    title: 'Contact person',
    fields: [
      { key: 'salutation', label: 'Salutation', options: ['Mr.', 'Mrs.', 'Ms.', 'Dr.'] },
      { key: 'first_name', rule: personName, maxLength: 60, label: 'First Name', required: true },
      { key: 'last_name', rule: personName, maxLength: 60, label: 'Last Name' },
      { key: 'email', rule: matches(/^[^\s@]+@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i, 'must be an email address such as name@company.com'), label: 'Email ID', type: 'email', required: true },
      { key: 'phone', rule: phone(6), maxLength: 20, label: 'Phone', type: 'tel' },
      { key: 'mobile_phone', rule: phone(10), maxLength: 20, label: 'Mobile Phone', type: 'tel', required: true },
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
      { key: 'gstin', label: 'GSTIN', upper: true, rule: matches(/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]{3}$/, 'must be 15 characters, such as 37ABCDE1234F1Z5'), maxLength: 15, hint: '15 characters' },
      { key: 'pan', label: 'PAN Number', upper: true, rule: matches(/^[A-Z]{5}\d{4}[A-Z]$/, 'must be 10 characters, such as ABCDE1234F'), maxLength: 10, hint: 'e.g. ABCDE1234F' },
      { key: 'tds_name', label: 'TDS Name' },
      { key: 'tds_section_code', rule: matches(/^[0-9A-Z][0-9A-Z ()/-]{1,19}$/i, 'must be a section code such as 194C'), maxLength: 20, label: 'TDS Section Code' },
      { key: 'tds_percentage', label: 'TDS Percentage', type: 'number' },
    ],
  },
  {
    title: 'Billing address',
    fields: [
      { key: 'billing_attention', maxLength: 100, label: 'Billing Attention' },
      { key: 'billing_address', label: 'Billing Address', type: 'textarea' },
      { key: 'billing_street2', label: 'Billing Street 2' },
      { key: 'billing_city', rule: placeName, maxLength: 60, label: 'Billing City' },
      { key: 'billing_state', rule: placeName, maxLength: 60, label: 'Billing State' },
      { key: 'billing_country', label: 'Billing Country', defaultValue: 'India', options: COUNTRIES },
      { key: 'billing_code', rule: matches(/^[A-Za-z0-9][A-Za-z0-9 -]{1,8}[A-Za-z0-9]$/, 'must be 3 to 10 letters or digits'), maxLength: 10, label: 'Billing Code (PIN)' },
      { key: 'billing_phone', rule: phone(6), maxLength: 20, label: 'Billing Phone', type: 'tel' },
      { key: 'billing_fax', rule: phone(6), maxLength: 20, label: 'Billing Fax' },
    ],
  },
  {
    title: 'Bank details',
    fields: [
      { key: 'bank_name', label: 'Bank Name' },
      { key: 'bank_account_number', label: 'Bank Account Number', rule: matches(/^[0-9A-Za-z]{6,34}$/, 'must be 6 to 34 digits or letters, without spaces'), maxLength: 34 },
      { key: 'beneficiary', rule: businessName, label: 'Beneficiary' },
      { key: 'ifsc', label: 'IFSC Number', upper: true, rule: matches(/^[A-Z]{4}0[0-9A-Z]{6}$/, 'must be 11 characters, such as SBIN0001234'), maxLength: 11, hint: 'e.g. SBIN0001234' },
    ],
  },
  {
    title: 'MSME registration',
    fields: [
      { key: 'msme_number', label: 'MSME Registration Number', upper: true, rule: matches(/^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/, 'must be an Udyam number, such as UDYAM-AP-01-0000001'), maxLength: 19, hint: 'UDYAM-AP-01-0000001' },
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

// What is wrong with one field's value, or null. The one set of rules for the
// website form, the admin form and the server.
export function fieldProblem(field: VendorField, raw: string): string | null {
  const value = field.upper ? raw.trim().toUpperCase() : raw.trim();
  if (!value) return field.required ? `${field.label} is required` : null;
  if (value.length > maxLengthOf(field)) return `${field.label} is too long`;
  if (field.options && !field.options.includes(value)) return `${field.label} is not valid`;
  if (field.type === 'number' && !(Number(value) >= 0 && Number(value) <= 100)) return `${field.label} must be 0 to 100`;
  if (field.rule && !field.rule.test(value)) return `${field.label} ${field.rule.message}`;
  return null;
}

export const maxLengthOf = (field: VendorField) => field.maxLength ?? (field.type === 'textarea' ? 500 : 200);

// The first problem with a whole registration, or null. `data` is what
// cleanVendorData returned.
export function vendorProblem(data: Record<string, string>): string | null {
  for (const field of VENDOR_FIELDS) {
    const problem = fieldProblem(field, data[field.key] ?? '');
    if (problem) return problem;
  }
  // Checks that need two fields. A GSTIN holds the PAN in characters 3 to 12.
  if (data.gstin && data.pan && data.gstin.slice(2, 12) !== data.pan) return 'PAN Number does not match the GSTIN';
  if (data.billing_country === 'India' && data.billing_code && !/^[1-9]\d{5}$/.test(data.billing_code.replace(' ', ''))) {
    return 'Billing Code (PIN) must be 6 digits for India';
  }
  return null;
}

// The export, in the order and with the headings of the vendor master template,
// so the file can be imported where the template is used.
export const VENDOR_TEMPLATE_COLUMNS: { header: string; key: string }[] = [
  ['Vendor Name', 'vendor_name'], ['Source Of Supply', 'source_of_supply'], ['Currency Code', 'currency_code'],
  ['Company Name', 'company_name'], ['Salutation', 'salutation'], ['First Name', 'first_name'], ['Last Name', 'last_name'],
  ['EmailID', 'email'], ['Phone', 'phone'], ['MobilePhone', 'mobile_phone'], ['Website', 'website'],
  ['GST Treatment', 'gst_treatment'], ['GST Identification Number (GSTIN)', 'gstin'], ['PAN Number', 'pan'],
  ['Billing Attention', 'billing_attention'], ['Billing Address', 'billing_address'], ['Billing Street2', 'billing_street2'],
  ['Billing City', 'billing_city'], ['Billing State', 'billing_state'], ['Billing Country', 'billing_country'],
  ['Billing Code', 'billing_code'], ['Billing Fax', 'billing_fax'], ['Billing Phone', 'billing_phone'],
  ['TDS Name', 'tds_name'], ['TDS Section Code', 'tds_section_code'], ['TDS Percentage', 'tds_percentage'],
  ['Bank Name', 'bank_name'], ['Bank Account Number', 'bank_account_number'], ['Beneficiary', 'beneficiary'],
  ['IFSC Number', 'ifsc'], ['MSME Registration number', 'msme_number'], ['MSME registration type', 'msme_type'],
].map(([header, key]) => ({ header, key }));
