'use client';

import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { AdminDataTable, type DataTableColumn, type ExportColumn } from './AdminDataTable';
import { formatAdminDate } from '@/lib/adminDate';
import { VENDOR_TEMPLATE_COLUMNS, type Vendor } from '@/lib/vendorFields';

const muted = (value: string | undefined) => <span className="text-xs text-slate-500">{value || '—'}</span>;

const columns: DataTableColumn<Vendor>[] = [
  {
    key: 'name',
    header: 'Vendor',
    accessor: (v) => v.fields.vendor_name,
    render: (v) => (
      <>
        <div className="font-normal text-slate-700 dark:text-slate-300">{v.fields.vendor_name}</div>
        {v.fields.company_name && <div className="text-xs text-slate-400">{v.fields.company_name}</div>}
      </>
    ),
  },
  { key: 'category', header: 'Category', choices: true, accessor: (v) => v.category, render: (v) => muted(v.category) },
  { key: 'email', header: 'Email', accessor: (v) => v.fields.email, render: (v) => muted(v.fields.email) },
  { key: 'mobile', header: 'Mobile', accessor: (v) => v.fields.mobile_phone, render: (v) => muted(v.fields.mobile_phone) },
  { key: 'city', header: 'City', accessor: (v) => v.fields.billing_city ?? '', render: (v) => muted(v.fields.billing_city) },
  { key: 'gstin', header: 'GSTIN', accessor: (v) => v.fields.gstin ?? '', render: (v) => muted(v.fields.gstin) },
  {
    key: 'created_at',
    header: 'Registered',
    accessor: (v) => v.created_at,
    render: (v) => <span className="text-xs text-slate-400">{formatAdminDate(v.created_at)}</span>,
  },
  {
    key: 'actions',
    header: '',
    accessor: () => '',
    sortable: false,
    render: (v) => (
      <Link
        href={`/admin/vendors/${v.id}`}
        aria-label="Edit"
        title="Edit"
        className="inline-flex items-center text-primary-600 dark:text-primary-500 hover:text-primary-700"
      >
        <Pencil className="w-4 h-4" />
      </Link>
    ),
  },
];

// Every field of the vendor master template, plus who and when.
const exportColumns: ExportColumn<Vendor>[] = [
  { header: 'S. No', value: (v) => v.id },
  ...VENDOR_TEMPLATE_COLUMNS.map(({ header, key }) => ({ header, value: (v: Vendor) => v.fields[key] ?? '' })),
  { header: 'Vendor Category', value: (v) => v.category },
  { header: 'Vendor Category Code', value: (v) => v.category_code },
  { header: 'Registered On', value: (v) => formatAdminDate(v.created_at) },
];

export function VendorListTable({ vendors }: { vendors: Vendor[] }) {
  return (
    <AdminDataTable
      columns={columns}
      rows={vendors}
      getRowKey={(v) => v.id}
      exportFileName="vendors"
      exportColumns={exportColumns}
      emptyMessage="No vendors have registered yet."
    />
  );
}
