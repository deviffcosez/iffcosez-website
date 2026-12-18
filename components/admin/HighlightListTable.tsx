'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2, Image as ImageIcon, PlayCircle } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { AdminDataTable, type DataTableColumn } from './AdminDataTable';
import { deleteHighlight } from '@/app/admin/(protected)/highlights/actions';
import type { AdminHighlightRow } from '@/lib/publicHighlights';

export function HighlightListTable({ highlights }: { highlights: AdminHighlightRow[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminHighlightRow | null>(null);
  const [deleting, startTransition] = useTransition();

  function remove() {
    if (!toDelete) return;
    startTransition(async () => {
      const res = await deleteHighlight(toDelete.id);
      setError(res.error);
      setToDelete(null);
      if (!res.error) router.refresh();
    });
  }

  const columns: DataTableColumn<AdminHighlightRow>[] = [
    {
      key: 'title',
      header: 'Title',
      accessor: (row) => row.title,
      render: (row) => (
        <>
          <div className="font-normal text-slate-700 dark:text-slate-300 max-w-md truncate" title={row.title}>
            {row.title}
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
      key: 'media_type',
      choices: true,
      header: 'Media',
      accessor: (row) => row.media_type,
      render: (row) => (
        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
          {row.media_type === 'youtube' ? (
            <PlayCircle className="w-3.5 h-3.5" />
          ) : (
            <ImageIcon className="w-3.5 h-3.5" />
          )}
          {row.media_type === 'youtube' ? 'YouTube' : 'Image'}
        </span>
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
            href={`/admin/highlights/${row.id}`}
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
        rows={highlights}
        getRowKey={(row) => row.id}
        exportFileName="highlights"
        emptyMessage="No highlights yet."
      />
      {toDelete && (
        <ConfirmDialog
          title="Delete this highlight?"
          message={`"${toDelete.title}" will be removed from the home page.`}
          confirmLabel="Delete Highlight"
          pending={deleting}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
