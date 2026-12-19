import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { AdminHeroSlideRow } from '@/lib/publicHeroSlides';
import { HeroSlideForm } from '@/components/admin/HeroSlideForm';

export default async function EditHeroSlidePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await callRpc<AdminHeroSlideRow[]>(supabase, 'fn_get_website_hero_slides', {
    p_id: Number(id),
  });
  const slide = data?.[0];
  if (!slide) notFound();

  return <HeroSlideForm slide={slide} />;
}
