// Banner images uploaded in the admin are stored as a path inside the
// website-media bucket (e.g. "hero-slides/<uuid>.jpeg"), not a full URL, so
// the data survives a change of Supabase project or domain. Full http(s) URLs
// and site paths ("/images/x.jpg") are passed through unchanged.
export const MEDIA_BUCKET = 'website-media';

export function resolveMediaUrl(value: string | null | undefined): string {
  const v = (value ?? '').trim();
  if (!v || /^https?:\/\//i.test(v) || v.startsWith('/')) return v;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${v}`;
}
