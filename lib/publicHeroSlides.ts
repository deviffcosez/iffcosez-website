import { unstable_cache } from 'next/cache';
import { createClient } from '@supabase/supabase-js';
import { resolveMediaUrl } from '@/lib/mediaUrl';

// Row shape returned by fn_list_public_website_hero_slides.
export interface HeroSlideRow {
  id: number;
  image_url: string;
  image_alt: string | null;
  eyebrow: string | null;
  title: string | null;
  subtitle: string | null;
  primary_label: string | null;
  primary_url: string | null;
  secondary_label: string | null;
  secondary_url: string | null;
  sort_order: number;
}

// Admin rows (fn_get_website_hero_slides) additionally carry status fields.
export interface AdminHeroSlideRow extends HeroSlideRow {
  published: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

// The hero that was hard-coded on the home page. Used when no slide is
// published (or the fetch fails), so the home page never loses its banner.
export const DEFAULT_HERO_SLIDE: HeroSlideRow = {
  id: 0,
  image_url: '', // no photo: plain navy background
  image_alt: null,
  eyebrow: 'A Industrial Park With Notified Multi Product SEZ and Domestic Tariff area',
  title: 'Your Gateway to Industrial Excellence',
  subtitle: "A Strategic Industrial Destination Backed by IFFCO's Cooperative Legacy",
  primary_label: 'Business Opportunities',
  primary_url: '/business-opportunities/',
  secondary_label: 'About IKSEZ',
  secondary_url: '/about-us/',
  sort_order: 0,
};

const fetchHeroSlides = unstable_cache(
  async (): Promise<HeroSlideRow[]> => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );
    const { data: envelope, error } = await supabase.rpc('fn_list_public_website_hero_slides');
    if (error) throw error;
    if (!envelope?.is_success) throw new Error(envelope?.message ?? 'Unknown error');
    return (envelope.data ?? []) as HeroSlideRow[];
  },
  ['hero-slide-list'],
  { tags: ['hero-slide-list'], revalidate: 300 }
);

// Never throws: falls back to the built-in hero so the home page always renders.
export async function getHeroSlides(): Promise<HeroSlideRow[]> {
  try {
    const slides = await fetchHeroSlides();
    return slides.length > 0
      ? slides.map((slide) => ({ ...slide, image_url: resolveMediaUrl(slide.image_url) }))
      : [DEFAULT_HERO_SLIDE];
  } catch {
    return [DEFAULT_HERO_SLIDE];
  }
}
