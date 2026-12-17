'use client';

import { useState, useTransition } from 'react';
import { Send } from 'lucide-react';
import { DataTable, type DataColumn, type DataFilter, type ListQuery } from '@buildframe/ui';
import { resendEmail, type FormState } from '@/app/admin/(protected)/email-templates/actions';
import type { EmailLogRow } from '@/lib/email/types';
import { errorCls, okCls } from './emailStyles';

const columns: DataColumn<EmailLogRow>[] = [
  { key: 'subject', label: 'Subject', primary: true, className: 'min-w-64', render: (r) => r.subject },
  {
    key: 'when',
    label: 'When (IST)',
    className: 'whitespace-nowrap',
    render: (r) => new Date(r.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
  },
  { key: 'event', label: 'Event', render: (r) => r.event_key },
  { key: 'kind', label: 'Type', render: (r) => r.kind },
  { key: 'provider', label: 'Provider', render: (r) => r.provider ?? '—' },
  { key: 'to', label: 'To', wide: true, render: (r) => r.to_addresses },
  {
    key: 'status',
    label: 'Status',
    wide: true,
    render: (r) => (
      <span className={r.status === 'failed' ? 'text-red-500' : 'text-emerald-600'}>
        {r.status}
        {r.resent_at && <span className="text-bf-muted"> (resent)</span>}
        {r.error && <span className="block max-w-sm break-words text-xs">{r.error}</span>}
      </span>
    ),
  },
];

const options = (values: string[]) => values.map((value) => ({ value, label: value }));

const filters: DataFilter[] = [
  { param: 'status', placeholder: 'All statuses', label: 'Status', options: options(['sent', 'failed']) },
  { param: 'kind', placeholder: 'All types', label: 'Type', options: options(['notification', 'acknowledgement', 'test']) },
];

export function EmailLogTable({ rows, total, query }: { rows: EmailLogRow[]; total: number; query: ListQuery }) {
  const [result, setResult] = useState<FormState>({ error: null });
  const [busy, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      {result.error && <p className={errorCls}>{result.error}</p>}
      {result.message && <p className={okCls}>{result.message}</p>}
      <DataTable
        actions={(r) =>
          r.can_resend && (
            <button
              type="button"
              disabled={busy}
              onClick={() => startTransition(async () => setResult(await resendEmail(r.id)))}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 dark:text-primary-500 hover:underline disabled:opacity-60"
            >
              <Send className="w-3 h-3" />
              Resend
            </button>
          )
        }
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id)}
        total={total}
        query={query}
        filters={filters}
        searchPlaceholder={null}
        noun={{ one: 'email', many: 'emails' }}
        emptyText="No emails to show."
        refresh={false}
      />
    </div>
  );
}
