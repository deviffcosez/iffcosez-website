import Link from 'next/link';
import { Images, Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { AdminHeroSlideRow } from '@/lib/publicHeroSlides';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { HeroSlideListTable } from '@/components/admin/HeroSlideListTable';

export default async function AdminHeroSlidesPage() {
  const supabase = await createClient();
  const { data: slides, error } = await callRpc<AdminHeroSlideRow[]>(
    supabase,
    'fn_get_website_hero_slides'
  );

  return (
    <>
      <AdminPageHeader
        icon={<Images className="w-4 h-4" />}
        title="Home Banner"
        subtitle="Background photos, text and buttons of the home page header. One published slide stays fixed; several rotate one by one."
        action={
          <Link
            href="/admin/hero-slides/new"
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-bold text-xs shadow-md transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Slide
          </Link>
        }
      />

      <div className="px-3 sm:px-4 py-4">
        {error ? (
          <p className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
            {error}
          </p>
        ) : (
          <HeroSlideListTable slides={slides ?? []} />
        )}
      </div>
    </>
  );
}
