'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Loader2, Pencil, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import {
  addHeroSlides,
  deleteHeroSlide,
  reorderHeroSlides,
  setHeroSlidePublished,
} from '@/app/admin/(protected)/hero-slides/actions';
import { createClient } from '@/lib/supabase/client';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import type { AdminHeroSlideRow } from '@/lib/publicHeroSlides';

const BUCKET = 'website-media';
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];
const MAX_SIZE_BYTES = 8 * 1024 * 1024;

export function HeroSlideListTable({ slides }: { slides: AdminHeroSlideRow[] }) {
  const router = useRouter();
  const [items, setItems] = useState(slides);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminHeroSlideRow | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  // Re-sync from the server after router.refresh() (adjust state during render).
  const [seen, setSeen] = useState(slides);
  if (seen !== slides) {
    setSeen(slides);
    setItems(slides);
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const previous = items;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    setError(null);
    startTransition(async () => {
      const res = await reorderHeroSlides(next.map((s) => s.id));
      if (res.error) {
        setError(res.error);
        setItems(previous);
      } else router.refresh();
    });
  }

  function togglePublished(slide: AdminHeroSlideRow) {
    setError(null);
    startTransition(async () => {
      const res = await setHeroSlidePublished(slide.id, !slide.published);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  function remove() {
    if (!toDelete) return;
    startTransition(async () => {
      const res = await deleteHeroSlide(toDelete.id);
      setError(res.error);
      setToDelete(null);
      if (!res.error) router.refresh();
    });
  }

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (fileRef.current) fileRef.current.value = '';
    if (files.length === 0) return;
    setError(null);

    const bad = files.find((f) => !ACCEPTED_TYPES.includes(f.type) || f.size > MAX_SIZE_BYTES);
    if (bad) {
      setError(`"${bad.name}": only PNG, JPEG, WebP or AVIF images up to 8MB are allowed.`);
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const urls: string[] = [];
      for (const file of files) {
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `hero-slides/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { cacheControl: '31536000', upsert: false });
        if (upErr) {
          setError(`"${file.name}": ${upErr.message}`);
          break;
        }
        urls.push(path);
      }
      if (urls.length > 0) {
        const res = await addHeroSlides(urls);
        if (res.error) setError(res.error);
        router.refresh();
      }
    } finally {
      setUploading(false);
    }
  }

  const disabled = busy || uploading;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
            uploading ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {uploading ? 'Uploading…' : 'Upload banner images'}
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={ACCEPTED_TYPES.join(',')}
            onChange={onFiles}
            disabled={uploading}
            className="hidden"
          />
        </label>
        <p className="text-[11px] text-slate-400">
          Select one or more images; each becomes a slide at the end. Use the arrows to set the order, then Edit to add text and buttons.
        </p>
      </div>

      {error && (
        <p className="mb-3 text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-slate-400 px-1 py-6">No banner slides yet — upload an image to add one.</p>
      ) : (
        <ol className="space-y-2">
          {items.map((slide, i) => (
            <li
              key={slide.id}
              className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <span className="w-6 text-center text-xs font-extrabold text-slate-400">{i + 1}</span>
              <div className="flex flex-col">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={disabled || i === 0}
                  aria-label="Move up"
                  title="Move up"
                  className="p-1 text-slate-500 hover:text-primary-600 disabled:opacity-30"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={disabled || i === items.length - 1}
                  aria-label="Move down"
                  title="Move down"
                  className="p-1 text-slate-500 hover:text-primary-600 disabled:opacity-30"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveMediaUrl(slide.image_url)}
                alt=""
                className="w-28 h-14 shrink-0 object-cover rounded-md border border-slate-200 dark:border-slate-800"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] text-slate-700 dark:text-slate-300 truncate">
                  {slide.title || <span className="text-slate-400">(no title)</span>}
                </div>
                {slide.subtitle && <div className="text-xs text-slate-400 truncate">{slide.subtitle}</div>}
              </div>
              <button
                type="button"
                onClick={() => togglePublished(slide)}
                disabled={disabled}
                title={slide.published ? 'Click to unpublish' : 'Click to publish'}
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide disabled:opacity-60 ${
                  slide.published
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                }`}
              >
                {slide.published ? 'Published' : 'Draft'}
              </button>
              <div className="flex items-center gap-3 pr-1">
                <Link
                  href={`/admin/hero-slides/${slide.id}`}
                  aria-label="Edit"
                  title="Edit"
                  className="inline-flex items-center text-primary-600 dark:text-primary-500 hover:text-primary-700 dark:hover:text-primary-400"
                >
                  <Pencil className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setToDelete(slide)}
                  aria-label="Delete"
                  title="Delete"
                  className="inline-flex items-center text-red-500 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this slide?"
          message="This slide will be removed from the home page banner."
          confirmLabel="Delete Slide"
          pending={busy}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
