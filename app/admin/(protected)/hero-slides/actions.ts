'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';

function bustHome() {
  revalidatePath('/admin/hero-slides');
  revalidateTag('hero-slide-list', 'max');
  // Marketing routes live under app/(marketing)/[lang]/ (see highlights/actions.ts).
  revalidatePath('/[lang]', 'page');
}

export async function saveHeroSlide(
  _prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const supabase = await createClient();

  const idRaw = formData.get('id') as string;
  const orderRaw = formData.get('sort_order') as string;

  const { data, error } = await callRpc<{ id: number }>(supabase, 'fn_save_website_hero_slide', {
    p_id: idRaw ? Number(idRaw) : null,
    p_image_url: formData.get('image_url'),
    p_image_alt: formData.get('image_alt') || null,
    p_eyebrow: formData.get('eyebrow') || null,
    p_title: formData.get('title') || null,
    p_subtitle: formData.get('subtitle') || null,
    p_primary_label: formData.get('primary_label') || null,
    p_primary_url: formData.get('primary_url') || null,
    p_secondary_label: formData.get('secondary_label') || null,
    p_secondary_url: formData.get('secondary_url') || null,
    p_sort_order: orderRaw ? Number(orderRaw) : 0,
    p_published: formData.get('published') === 'on',
  });

  if (error) return { error };

  bustHome();
  redirect(data?.id ? `/admin/hero-slides/${data.id}/` : '/admin/hero-slides/');
}

export async function deleteHeroSlide(id: number): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { error } = await callRpc(supabase, 'fn_delete_website_hero_slide', { p_id: id });
  if (error) return { error };
  bustHome();
  return { error: null };
}
