'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { AdminHeroSlideRow } from '@/lib/publicHeroSlides';

function bustHome() {
  revalidatePath('/admin/hero-slides');
  // updateTag expires the slide list now, so the next visit shows the change (revalidateTag would serve the old list once first).
  updateTag('hero-slide-list');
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

// ── List-page helpers: bulk add, reorder, publish toggle ────────────────
// These reuse fn_save_website_hero_slide (it replaces the whole row), so each
// one reads the current rows first and re-sends them with one field changed.

async function loadSlides(supabase: Awaited<ReturnType<typeof createClient>>) {
  return callRpc<AdminHeroSlideRow[]>(supabase, 'fn_get_website_hero_slides');
}

function saveParams(row: AdminHeroSlideRow, over: Partial<AdminHeroSlideRow> = {}) {
  const r = { ...row, ...over };
  return {
    p_id: r.id,
    p_image_url: r.image_url,
    p_image_alt: r.image_alt,
    p_eyebrow: r.eyebrow,
    p_title: r.title,
    p_subtitle: r.subtitle,
    p_primary_label: r.primary_label,
    p_primary_url: r.primary_url,
    p_secondary_label: r.secondary_label,
    p_secondary_url: r.secondary_url,
    p_sort_order: r.sort_order,
    p_published: r.published,
  };
}

// New slides from uploaded images, added at the end of the order. Text and
// buttons are filled in afterwards by editing each slide.
export async function addHeroSlides(urls: string[]): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data: rows, error: loadError } = await loadSlides(supabase);
  if (loadError) return { error: loadError };

  let order = Math.max(0, ...(rows ?? []).map((r) => r.sort_order));
  for (const url of urls) {
    order += 1;
    const { error } = await callRpc(supabase, 'fn_save_website_hero_slide', {
      p_id: null,
      p_image_url: url,
      p_sort_order: order,
      p_published: true,
    });
    if (error) {
      bustHome();
      return { error };
    }
  }
  bustHome();
  return { error: null };
}

// ids in the new display order; numbers them 1..n.
export async function reorderHeroSlides(ids: number[]): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data: rows, error: loadError } = await loadSlides(supabase);
  if (loadError) return { error: loadError };

  const byId = new Map((rows ?? []).map((r) => [r.id, r]));
  for (const [i, id] of ids.entries()) {
    const row = byId.get(id);
    if (!row || row.sort_order === i + 1) continue;
    const { error } = await callRpc(supabase, 'fn_save_website_hero_slide', saveParams(row, { sort_order: i + 1 }));
    if (error) {
      bustHome();
      return { error };
    }
  }
  bustHome();
  return { error: null };
}

export async function setHeroSlidePublished(id: number, published: boolean): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data: rows, error: loadError } = await loadSlides(supabase);
  if (loadError) return { error: loadError };
  const row = rows?.find((r) => r.id === id);
  if (!row) return { error: 'Slide not found.' };
  const { error } = await callRpc(supabase, 'fn_save_website_hero_slide', saveParams(row, { published }));
  if (error) return { error };
  bustHome();
  return { error: null };
}
