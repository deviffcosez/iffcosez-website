import Link from 'next/link';
import { ScrollText } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { EmailLogRow } from '@/lib/email/types';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { RefreshButton } from '@/components/admin/RefreshButton';
import { errorCls } from '@/components/admin/emailStyles';

const STATUSES = ['sent', 'failed'];
const KINDS = ['notification', 'acknowledgement', 'test'];

interface LogPage {
  rows: EmailLogRow[];
  total: number;
  page_size: number;
}

export default async function EmailLogPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; kind?: string; page?: string }>;
}) {
  const query = await searchParams;
  const status = STATUSES.find((s) => s === query.status);
  const kind = KINDS.find((k) => k === query.kind);
  const page = Math.min(Math.max(Math.floor(Number(query.page)) || 1, 1), 100000);

  const supabase = await createClient();
  const { data, error } = await callRpc<LogPage>(supabase, 'fn_get_email_log', {
    p_status: status ?? null,
    p_kind: kind ?? null,
    p_page_index: page,
  });
  const pages = data ? Math.max(Math.ceil(data.total / data.page_size), 1) : 1;

  const href = (next: { status?: string; kind?: string; page?: number }) => ({
    pathname: '/admin/email-log/',
    query: Object.fromEntries(Object.entries({ status, kind, ...next }).filter(([, v]) => v)),
  });
  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-bold border ${
      active
        ? 'bg-primary-600 border-primary-600 text-white'
        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;
  const filter = (name: 'status' | 'kind', values: string[], current?: string) => (
    <div className="flex flex-wrap items-center gap-2">
      {[undefined, ...values].map((value) => (
        <Link key={value ?? 'all'} href={href({ [name]: value, page: undefined })} className={chip(current === value)}>
          {value ?? (name === 'status' ? 'All statuses' : 'All types')}
        </Link>
      ))}
    </div>
  );

  return (
    <>
      <AdminPageHeader
        icon={<ScrollText className="w-4 h-4" />}
        title="Email Log"
        subtitle="Every email the website tried to send."
        action={<RefreshButton />}
      />
      <div className="px-4 sm:px-6 py-6 space-y-4">
        {error && <p className={errorCls}>{error}</p>}
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          {filter('status', STATUSES, status)}
          {filter('kind', KINDS, kind)}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500">
              <tr>
                {['When (IST)', 'Event', 'Type', 'Provider', 'To', 'Subject', 'Status'].map((h) => (
                  <th key={h} className="px-4 py-2">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-200 dark:border-slate-800 align-top">
                  <td className="px-4 py-2 whitespace-nowrap">
                    {new Date(row.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </td>
                  <td className="px-4 py-2">{row.event_key}</td>
                  <td className="px-4 py-2">{row.kind}</td>
                  <td className="px-4 py-2">{row.provider ?? '—'}</td>
                  <td className="px-4 py-2">{row.to_addresses}</td>
                  <td className="px-4 py-2">{row.subject}</td>
                  <td className={`px-4 py-2 ${row.status === 'failed' ? 'text-red-500' : 'text-emerald-600'}`}>
                    {row.status}
                    {row.error && <span className="block max-w-sm break-words">{row.error}</span>}
                  </td>
                </tr>
              ))}
              {data && !data.rows.length && (
                <tr><td colSpan={7} className="px-4 py-3 text-slate-500">No emails to show.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {data && (
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{data.total} emails · page {page} of {pages}</span>
            <span className="flex gap-2">
              {page > 1 && <Link href={href({ page: page - 1 })} className={chip(false)}>Previous</Link>}
              {page < pages && <Link href={href({ page: page + 1 })} className={chip(false)}>Next</Link>}
            </span>
          </div>
        )}
      </div>
    </>
  );
}
