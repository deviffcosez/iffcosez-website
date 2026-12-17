import { ScrollText } from 'lucide-react';
import { parseList } from '@buildframe/ui/core';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { EmailLogRow } from '@/lib/email/types';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmailLogTable } from '@/components/admin/EmailLogTable';
import { RefreshButton } from '@/components/admin/RefreshButton';
import { errorCls } from '@/components/admin/emailStyles';

interface LogPage {
  rows: EmailLogRow[];
  total: number;
}

export default async function EmailLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The database sorts newest first; there are no sortable columns.
  const query = parseList(await searchParams, {
    filters: { status: ['sent', 'failed'], kind: ['notification', 'acknowledgement', 'test'] },
    sorts: [],
    defaultSort: 'created_at',
  });

  const supabase = await createClient();
  const { data, error } = await callRpc<LogPage>(supabase, 'fn_get_email_log', {
    p_status: query.filters.status || null,
    p_kind: query.filters.kind || null,
    p_page_index: Math.min(query.page, 100000),
    p_page_size: query.size,
  });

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
        {data && <EmailLogTable rows={data.rows} total={data.total} query={query} />}
      </div>
    </>
  );
}
