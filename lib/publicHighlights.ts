import { unstable_cache } from 'next/cache';
import { createClient } from '@supabase/supabase-js';

export type HighlightMediaType = 'image' | 'youtube';

// Row shape returned by fn_list_public_website_highlights.
export interface HighlightRow {
  id: number;
  title: string;
  subtitle: string | null;
  media_type: HighlightMediaType;
  image_url: string | null;
  image_alt: string | null;
  youtube_id: string | null;
  sort_order: number;
}

// Admin rows (fn_get_website_highlights) additionally carry status fields.
export interface AdminHighlightRow extends HighlightRow {
  published: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

const fetchHighlights = unstable_cache(
  async (): Promise<HighlightRow[]> => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );
    const { data: envelope, error } = await supabase.rpc('fn_list_public_website_highlights');
    if (error) throw error;
    if (!envelope?.is_success) throw new Error(envelope?.message ?? 'Unknown error');
    return (envelope.data ?? []) as HighlightRow[];
  },
  ['highlight-list'],
  { tags: ['highlight-list'], revalidate: 300 }
);

// Never throws: a failed fetch just hides the section instead of breaking the home page.
export async function getPublishedHighlights(): Promise<HighlightRow[]> {
  try {
    return await fetchHighlights();
  } catch {
    return [];
  }
}

// Accepts a bare 11-char id or any common YouTube URL (watch, youtu.be, embed, shorts, live).
export function parseYouTubeId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    let id: string | null = null;
    if (host === 'youtu.be') id = url.pathname.split('/')[1] ?? null;
    else if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      id = url.searchParams.get('v');
      if (!id) {
        const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/);
        id = m ? m[1] : null;
      }
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
