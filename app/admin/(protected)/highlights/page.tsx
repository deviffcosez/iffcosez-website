import Link from 'next/link';
import { Sparkles, Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { AdminHighlightRow } from '@/lib/publicHighlights';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { HighlightListTable } from '@/components/admin/HighlightListTable';

export default async function AdminHighlightsPage() {
  const supabase = await createClient();
  const { data: highlights, error } = await callRpc<AdminHighlightRow[]>(
    supabase,
    'fn_get_website_highlights'
  );

  return (
    <>
      <AdminPageHeader
        icon={<Sparkles className="w-4 h-4" />}
        title="Highlights"
        subtitle="Image or YouTube blocks shown in the Highlights section of the home page."
        action={
          <Link
            href="/admin/highlights/new"
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-bold text-xs shadow-md transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Highlight
          </Link>
        }
      />

      <div className="px-3 sm:px-4 py-4">
        {error ? (
          <p className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
            {error}
          </p>
        ) : (
          <HighlightListTable highlights={highlights ?? []} />
        )}
      </div>
    </>
  );
}
