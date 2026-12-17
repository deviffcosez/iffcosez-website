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
      <div className="px-4 sm:px-6 py-6 space-y-4">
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
      </div>
    </>
  );
}
