'use client';

import { useActionState, useRef, useState } from 'react';
import { Images, Loader2, Upload, X } from 'lucide-react';
import { saveHeroSlide } from '@/app/admin/(protected)/hero-slides/actions';
import { createClient } from '@/lib/supabase/client';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import type { AdminHeroSlideRow } from '@/lib/publicHeroSlides';
import { AdminPageHeader } from './AdminPageHeader';
import { CollapsibleSection } from './CollapsibleSection';
import { submitWithoutReset } from './submitWithoutReset';

const inputCls =
  'w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[13px] focus:outline-none focus:border-primary-500 transition';
const labelCls =
  'text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5 block';
const Required = () => <span className="text-red-500 normal-case">&nbsp;*</span>;

const FORM_ID = 'hero-slide-form';
const BUCKET = 'website-media';
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];
const MAX_SIZE_BYTES = 8 * 1024 * 1024;

export function HeroSlideForm({ slide }: { slide?: AdminHeroSlideRow }) {
  const [state, formAction, pending] = useActionState(saveHeroSlide, { error: null });
  const [imageUrl, setImageUrl] = useState(slide?.image_url ?? '');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setUploadError('Only PNG, JPEG, WebP, or AVIF images are allowed.');
    } else if (file.size > MAX_SIZE_BYTES) {
      setUploadError('File is larger than 8MB.');
    } else {
      setUploading(true);
      try {
        const supabase = createClient();
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `hero-slides/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { cacheControl: '31536000', upsert: false });
        if (error) setUploadError(error.message);
        else setImageUrl(path);
      } finally {
        setUploading(false);
      }
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <>
      <AdminPageHeader
        icon={<Images className="w-4 h-4" />}
        title={slide ? 'Edit Banner Slide' : 'New Banner Slide'}
        subtitle={slide ? slide.title || 'Home page banner slide' : 'Add a slide to the home page banner.'}
        action={
          <button
            type="submit"
            form={FORM_ID}
            disabled={pending || uploading}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-60 text-white font-bold text-xs shadow-md transition-colors"
          >
            {pending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {pending ? 'Saving…' : slide ? 'Save Changes' : 'Create Slide'}
          </button>
        }
      />

      <div className="px-4 sm:px-6 py-6">
        <form id={FORM_ID} onSubmit={submitWithoutReset(formAction)} className="space-y-4">
          {slide && <input type="hidden" name="id" defaultValue={slide.id} />}

          {state.error && (
            <p className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
              {state.error}
            </p>
          )}

          <CollapsibleSection title="Background image">
            <div className="space-y-2">
              <label className={labelCls} htmlFor="image_url">Image<Required /></label>
              <div className="flex items-center gap-2">
                <input
                  id="image_url"
                  name="image_url"
                  required
                  placeholder="Upload an image (or paste a URL / site path like /images/photo.jpg)"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className={inputCls}
                />
                <label
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
                    uploading ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Upload
                  <input
                    ref={fileRef}
                    type="file"
                    accept={ACCEPTED_TYPES.join(',')}
                    onChange={onFile}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>
              <p className="text-[11px] text-slate-400">
                Wide landscape photo, about 1600 × 800 or larger. The left side sits under a dark overlay so the text stays readable.
              </p>
              {uploadError && <p className="text-xs font-semibold text-red-500">{uploadError}</p>}
              {imageUrl && (
                <div className="relative w-72 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resolveMediaUrl(imageUrl)} alt="Preview" className="w-full h-auto block" />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    title="Clear"
                    className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              <div>
                <label className={labelCls} htmlFor="image_alt">Image description / alt text (optional)</label>
                <input id="image_alt" name="image_alt" defaultValue={slide?.image_alt ?? ''} className={inputCls} />
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Text">
            <div className="space-y-4">
              <div>
                <label className={labelCls} htmlFor="eyebrow">Small line above the title (optional)</label>
                <input id="eyebrow" name="eyebrow" defaultValue={slide?.eyebrow ?? ''} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="title">Title (optional)</label>
                <input id="title" name="title" defaultValue={slide?.title ?? ''} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="subtitle">Sub title (optional)</label>
                <textarea id="subtitle" name="subtitle" rows={3} defaultValue={slide?.subtitle ?? ''} className={inputCls} />
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Buttons">
            <p className="text-[11px] text-slate-400 mb-3">
              Leave a button&apos;s label and link empty to hide it. Links can be a site page like /about-us/ or a full https:// address.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls} htmlFor="primary_label">Button 1 label</label>
                <input id="primary_label" name="primary_label" defaultValue={slide?.primary_label ?? ''} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="primary_url">Button 1 link</label>
                <input id="primary_url" name="primary_url" placeholder="/business-opportunities/" defaultValue={slide?.primary_url ?? ''} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="secondary_label">Button 2 label</label>
                <input id="secondary_label" name="secondary_label" defaultValue={slide?.secondary_label ?? ''} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="secondary_url">Button 2 link</label>
                <input id="secondary_url" name="secondary_url" placeholder="/about-us/" defaultValue={slide?.secondary_url ?? ''} className={inputCls} />
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Display">
            <div className="space-y-4">
              <div className="max-w-xs">
                <label className={labelCls} htmlFor="sort_order">
                  Display order
                  <span className="ml-1 font-normal normal-case text-slate-400">(lower shows first)</span>
                </label>
                <input id="sort_order" name="sort_order" type="number" defaultValue={slide?.sort_order ?? 0} className={inputCls} />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                <input type="checkbox" name="published" defaultChecked={slide?.published ?? true} className="rounded" />
                Published (unchecked = draft, hidden from the home page)
              </label>
            </div>
          </CollapsibleSection>
        </form>
      </div>
    </>
  );
}
