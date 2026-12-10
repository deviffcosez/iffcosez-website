import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

// Footer visitor counter. POST = a browser seen for the first time (adds one),
// GET = just read the total. Never errors the page: on failure total is null
// and the footer hides the counter.
async function hit(countNew: boolean) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
  const { data, error } = await supabase.rpc('fn_hit_website_visitor_counter', { p_count_new: countNew });
  const total = !error && data?.is_success ? Number(data.total) : null;
  return NextResponse.json({ total });
}

export const GET = () => hit(false);
export const POST = () => hit(true);
