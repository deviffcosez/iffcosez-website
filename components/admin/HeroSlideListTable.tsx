'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2 } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { AdminDataTable, type DataTableColumn } from './AdminDataTable';
import { deleteHeroSlide } from '@/app/admin/(protected)/hero-slides/actions';
import type { AdminHeroSlideRow } from '@/lib/publicHeroSlides';

export function HeroSlideListTable({ slides }: { slides: AdminHeroSlideRow[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminHeroSlideRow | null>(null);
  const [deleting, startTransition] = useTransition();

  function remove() {
    if (!toDelete) return;
    startTransition(async () => {
      const res = await deleteHeroSlide(toDelete.id);
      setError(res.error);
      setToDelete(null);
      if (!res.error) router.refresh();
    });
  }

  const columns: DataTableColumn<AdminHeroSlideRow>[] = [
    {
      key: 'image',
      header: 'Image',
      accessor: (row) => row.image_url,
      sortable: false,
      render: (row) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.image_url} alt="" className="w-24 h-12 object-cover rounded-md border border-slate-200 dark:border-slate-800" />
      ),
    },
    {
      key: 'title',
      header: 'Text',
      accessor: (row) => row.title ?? '',
      render: (row) => (
        <>
          <div className="font-normal text-slate-700 dark:text-slate-300 max-w-md truncate" title={row.title ?? ''}>
            {row.title || <span className="text-slate-400">(no title)</span>}
          </div>
          {row.subtitle && (
            <div className="text-xs text-slate-400 max-w-md truncate" title={row.subtitle}>
              {row.subtitle}
            </div>
          )}
        </>
      ),
    },
    {
      key: 'sort_order',
      header: 'Order',
      accessor: (row) => row.sort_order,
      render: (row) => <span className="text-xs text-slate-500">{row.sort_order}</span>,
    },
    {
      key: 'status',
      choices: true,
      header: 'Status',
      accessor: (row) => (row.published ? 'Published' : 'Draft'),
      render: (row) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
            row.published
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
          }`}
        >
          {row.published ? 'Published' : 'Draft'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      accessor: () => '',
      sortable: false,
      render: (row) => (
        <div className="flex items-center justify-end gap-3">
          <Link
            href={`/admin/hero-slides/${row.id}`}
            onClick={(e) => e.stopPropagation()}
            aria-label="Edit"
            title="Edit"
            className="inline-flex items-center text-primary-600 dark:text-primary-500 hover:text-primary-700 dark:hover:text-primary-400"
          >
            <Pencil className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setToDelete(row);
            }}
            aria-label="Delete"
            title="Delete"
            className="inline-flex items-center text-red-500 hover:text-red-600"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      {error && (
        <p className="mb-3 text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </p>
      )}
      <AdminDataTable
        columns={columns}
        rows={slides}
        getRowKey={(row) => row.id}
        exportFileName="home-banner"
        emptyMessage="No banner slides yet — the built-in banner is shown."
      />
      {toDelete && (
        <ConfirmDialog
          title="Delete this slide?"
          message={`This slide will be removed from the home page banner.`}
          confirmLabel="Delete Slide"
          pending={deleting}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
