'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import { parseYouTubeId } from '@/lib/publicHighlights';

function bustHome() {
  revalidatePath('/admin/highlights');
  revalidateTag('highlight-list', 'max');
  // Marketing routes live under app/(marketing)/[lang]/ (see testimonials/actions.ts).
  revalidatePath('/[lang]', 'page');
}

export async function saveHighlight(
  _prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const supabase = await createClient();

  const idRaw = formData.get('id') as string;
  const orderRaw = formData.get('sort_order') as string;
  const mediaType = formData.get('media_type') === 'youtube' ? 'youtube' : 'image';

  let youtubeId: string | null = null;
  if (mediaType === 'youtube') {
    youtubeId = parseYouTubeId(String(formData.get('youtube') ?? ''));
    if (!youtubeId) return { error: 'Enter a valid YouTube link or 11-character video ID.' };
  }

  const { data, error } = await callRpc<{ id: number }>(supabase, 'fn_save_website_highlight', {
    p_id: idRaw ? Number(idRaw) : null,
    p_title: formData.get('title'),
    p_subtitle: formData.get('subtitle') || null,
    p_media_type: mediaType,
    p_image_url: mediaType === 'image' ? formData.get('image_url') || null : null,
    p_image_alt: formData.get('image_alt') || null,
    p_youtube_id: youtubeId,
    p_sort_order: orderRaw ? Number(orderRaw) : 0,
    p_published: formData.get('published') === 'on',
  });

  if (error) return { error };

  bustHome();
  redirect(data?.id ? `/admin/highlights/${data.id}/` : '/admin/highlights/');
}

export async function deleteHighlight(id: number): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { error } = await callRpc(supabase, 'fn_delete_website_highlight', { p_id: id });
  if (error) return { error };
  bustHome();
  return { error: null };
}
