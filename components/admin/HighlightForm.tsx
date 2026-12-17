'use client';

import { Combobox } from '@buildframe/ui';
import { useActionState, useRef, useState } from 'react';
import { Sparkles, Loader2, Upload, X } from 'lucide-react';
import { saveHighlight } from '@/app/admin/(protected)/highlights/actions';
import { createClient } from '@/lib/supabase/client';
import type { AdminHighlightRow } from '@/lib/publicHighlights';
import { AdminPageHeader } from './AdminPageHeader';
import { CollapsibleSection } from './CollapsibleSection';
import { submitWithoutReset } from './submitWithoutReset';

const inputCls =
  'w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[13px] focus:outline-none focus:border-primary-500 transition';
const labelCls =
  'text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5 block';
const Required = () => <span className="text-red-500 normal-case">&nbsp;*</span>;

const FORM_ID = 'highlight-form';
const BUCKET = 'website-media';
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export function HighlightForm({ highlight }: { highlight?: AdminHighlightRow }) {
  const [state, formAction, pending] = useActionState(saveHighlight, { error: null });
  const [mediaType, setMediaType] = useState<'image' | 'youtube'>(highlight?.media_type ?? 'image');
  const [imageUrl, setImageUrl] = useState(highlight?.image_url ?? '');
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
      setUploadError('File is larger than 5MB.');
    } else {
      setUploading(true);
      try {
        const supabase = createClient();
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `highlights/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { cacheControl: '31536000', upsert: false });
        if (error) setUploadError(error.message);
        else setImageUrl(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
      } finally {
        setUploading(false);
      }
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <>
      <AdminPageHeader
        icon={<Sparkles className="w-4 h-4" />}
        title={highlight ? 'Edit Highlight' : 'New Highlight'}
        subtitle={highlight ? highlight.title : 'Add a block to the home page Highlights section.'}
        action={
          <button
            type="submit"
            form={FORM_ID}
            disabled={pending || uploading}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-60 text-white font-bold text-xs shadow-md transition-colors"
          >
            {pending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {pending ? 'Saving…' : highlight ? 'Save Changes' : 'Create Highlight'}
          </button>
        }
      />

      <div className="px-4 sm:px-6 py-6">
        <form id={FORM_ID} onSubmit={submitWithoutReset(formAction)} className="space-y-4">
          {highlight && <input type="hidden" name="id" defaultValue={highlight.id} />}

          {state.error && (
            <p className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
              {state.error}
            </p>
          )}

          <CollapsibleSection title="Text">
            <div className="space-y-4">
              <div>
                <label className={labelCls} htmlFor="title">Title<Required /></label>
                <input id="title" name="title" required defaultValue={highlight?.title} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="subtitle">Sub title (optional)</label>
                <textarea id="subtitle" name="subtitle" rows={3} defaultValue={highlight?.subtitle ?? ''} className={inputCls} />
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Media">
            <div className="space-y-4">
              <div>
                <label className={labelCls} htmlFor="media_type">Type</label>
                <Combobox
                  id="media_type"
                  name="media_type"
                  required
                  value={mediaType}
                  onChange={(v) => setMediaType(v as 'image' | 'youtube')}
                  options={[
                    { value: 'image', label: 'Image' },
                    { value: 'youtube', label: 'YouTube video' },
                  ]}
                />
              </div>

              {mediaType === 'youtube' ? (
                <div>
                  <label className={labelCls} htmlFor="youtube">YouTube link or video ID<Required /></label>
                  <input
                    id="youtube"
                    name="youtube"
                    required
                    placeholder="https://www.youtube.com/watch?v=djiJHxGUb6Q"
                    defaultValue={highlight?.youtube_id ?? ''}
                    className={inputCls}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className={labelCls} htmlFor="image_url">Image<Required /></label>
                  <div className="flex items-center gap-2">
                    <input
                      id="image_url"
                      name="image_url"
                      required
                      placeholder="Upload, or paste a URL / site path like /images/photo.jpg"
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
                  {uploadError && <p className="text-xs font-semibold text-red-500">{uploadError}</p>}
                  {imageUrl && (
                    <div className="relative w-48 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imageUrl} alt="Preview" className="w-full h-auto block" />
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
                    <input id="image_alt" name="image_alt" defaultValue={highlight?.image_alt ?? ''} className={inputCls} />
                  </div>
                </div>
              )}
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Display">
            <div className="space-y-4">
              <div className="max-w-xs">
                <label className={labelCls} htmlFor="sort_order">
                  Display order
                  <span className="ml-1 font-normal normal-case text-slate-400">(lower shows first)</span>
                </label>
                <input id="sort_order" name="sort_order" type="number" defaultValue={highlight?.sort_order ?? 0} className={inputCls} />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                <input type="checkbox" name="published" defaultChecked={highlight?.published ?? true} className="rounded" />
                Published (unchecked = draft, hidden from the home page)
              </label>
            </div>
          </CollapsibleSection>
        </form>
      </div>
    </>
  );
}
