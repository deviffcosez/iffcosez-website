import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { AdminHighlightRow } from '@/lib/publicHighlights';
import { HighlightForm } from '@/components/admin/HighlightForm';

export default async function EditHighlightPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await callRpc<AdminHighlightRow[]>(supabase, 'fn_get_website_highlights', {
    p_id: Number(id),
  });
  const highlight = data?.[0];
  if (!highlight) notFound();

  return <HighlightForm highlight={highlight} />;
}
