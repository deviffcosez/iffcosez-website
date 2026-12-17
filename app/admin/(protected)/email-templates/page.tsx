import Link from 'next/link';
import { Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { EmailSettings } from '@/lib/email/types';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { errorCls } from '@/components/admin/emailStyles';

const cardCls = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900';

export default async function EmailTemplatesPage() {
  const supabase = await createClient();
  const { data, error } = await callRpc<EmailSettings>(supabase, 'fn_get_email_settings');

  return (
    <>
      <AdminPageHeader
        icon={<Mail className="w-4 h-4" />}
        title="Email Templates"
        subtitle="Who receives each email, and what it says."
      />
      <div className="px-4 sm:px-6 py-6 space-y-6">
        {error && <p className={errorCls}>{error}</p>}

        <div className={`${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
          {data?.templates.map((t) => (
            <Link
              key={t.id}
              href={`/admin/email-templates/${t.id}`}
              className="flex items-center justify-between gap-4 px-4 py-3 text-[13px] hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              <span className="font-bold">{t.name}</span>
              <span className="text-slate-500 truncate">
                {!t.is_active ? 'Off' : t.to_addresses || 'No receiver set'}
                {t.is_active && t.send_ack ? ' · acknowledgement on' : ''}
              </span>
            </Link>
          ))}
        </div>

        <div>
          <h2 className="text-sm font-extrabold mb-2">Recently sent</h2>
          <div className={`${cardCls} overflow-x-auto`}>
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500">
                <tr>
                  {['When (IST)', 'Type', 'To', 'Subject', 'Status'].map((h) => (
                    <th key={h} className="px-4 py-2">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data?.log.map((row) => (
                  <tr key={row.id} className="border-t border-slate-200 dark:border-slate-800 align-top">
                    <td className="px-4 py-2 whitespace-nowrap">
                      {new Date(row.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </td>
                    <td className="px-4 py-2">{row.kind}</td>
                    <td className="px-4 py-2">{row.to_addresses}</td>
                    <td className="px-4 py-2">{row.subject}</td>
                    <td className={`px-4 py-2 ${row.status === 'failed' ? 'text-red-500' : 'text-emerald-600'}`}>
                      {row.status}
                      {row.error && <span className="block max-w-sm break-words">{row.error}</span>}
                    </td>
                  </tr>
                ))}
                {!data?.log.length && (
                  <tr><td colSpan={5} className="px-4 py-3 text-slate-500">Nothing sent yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
