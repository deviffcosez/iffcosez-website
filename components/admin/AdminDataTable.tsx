'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import { Download, FileSpreadsheet } from 'lucide-react';
import { DataTable, applyList, downloadCsv, parseList, type DataColumn, type DataFilter } from '@buildframe/ui';

// The admin lists: @buildframe/ui's DataTable for a list the page has already
// loaded in full. Search, filters, sort and page live in the URL and are
// applied here. For a list too long to load whole, use DataTable directly with
// a paged database function (see EmailLogTable).
//
// Excel export lazy-loads `xlsx` (SheetJS) and only ever writes our own rows.
// package.json pins it to SheetJS's CDN build, as the npm registry copy is old
// and has known vulnerabilities.
export interface DataTableColumn<T> {
  key: string;
  header: string;
  accessor: (row: T) => string | number | boolean | null | undefined;
  render?: (row: T) => React.ReactNode;
  sortable?: boolean;
  // Offers a filter listing the values found in this column.
  choices?: boolean;
}

const text = (value: unknown) => (value == null ? '' : String(value));

// A column of an export that is not the same as a column on screen.
export interface ExportColumn<T> {
  header: string;
  value: (row: T) => string | number | null | undefined;
}

export function AdminDataTable<T>({
  columns,
  rows,
  getRowKey,
  exportFileName = 'export',
  emptyMessage = 'No records found.',
  exportColumns,
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  exportFileName?: string;
  emptyMessage?: string;
  // When given, both downloads hold these columns (for every row that matches
  // the search and filters) instead of just the ones on screen.
  exportColumns?: ExportColumn<T>[];
}) {
  const searchParams = useSearchParams();
  const data = columns.filter((c) => c.key !== 'actions');
  const actions = columns.find((c) => c.key === 'actions');
  const sortable = data.filter((c) => c.sortable !== false);
  const choices = data.filter((c) => c.choices);

  const query = parseList(Object.fromEntries(searchParams), {
    filters: Object.fromEntries(choices.map((c) => [c.key, null])),
    sorts: sortable.map((c) => c.key),
    defaultSort: '',
    defaultDir: 'asc',
  });

  const spec: Parameters<typeof applyList<T>>[2] = {
    search: (row) => data.map((c) => text(c.accessor(row))).join(' '),
    sorts: Object.fromEntries(
      sortable.map((c) => [
        c.key,
        (row: T) => {
          const value = c.accessor(row);
          return typeof value === 'number' ? value : text(value).toLowerCase() || null;
        },
      ])
    ),
    filters: Object.fromEntries(
      choices.map((c) => [c.key, (row: T, value: string) => !value || text(c.accessor(row)) === value])
    ),
  };
  // applyList gives no rows for a page past the end (say, after deleting the
  // only row on the last page), so step back to the last page that has some.
  let result = applyList(rows, query, spec);
  if (result.total > 0 && result.rows.length === 0) {
    result = applyList(rows, { ...query, page: Math.ceil(result.total / query.size) }, spec);
  }

  const filters: DataFilter[] = choices.map((c) => ({
    param: c.key,
    placeholder: `All: ${c.header}`,
    label: c.header,
    options: [...new Set(rows.map((row) => text(c.accessor(row))).filter(Boolean))]
      .sort()
      .map((value) => ({ value, label: value.replace(/_/g, ' ') })),
  }));

  const tableColumns: DataColumn<T>[] = data.map((c) => ({
    key: c.key,
    label: c.header,
    sort: c.sortable === false ? undefined : c.key,
    render: c.render ?? ((row) => text(c.accessor(row))),
  }));

  // Exports hold every row that matches, in the columns on screen.
  const shownColumns = (keys: string[]): ExportColumn<T>[] =>
    exportColumns ?? keys.flatMap((key) => data.filter((c) => c.key === key)).map((c) => ({ header: c.header, value: c.accessor as ExportColumn<T>['value'] }));

  async function exportExcel(keys: string[]) {
    const XLSX = await import('xlsx');
    const shown = shownColumns(keys);
    const sheet = XLSX.utils.aoa_to_sheet([
      shown.map((c) => c.header),
      // Only real numbers become numbers, so phone numbers stay as typed.
      ...result.all.map((row) =>
        shown.map((c) => {
          const value = c.value(row);
          return typeof value === 'number' ? value : text(value);
        })
      ),
    ]);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Data');
    XLSX.writeFile(book, `${exportFileName}.xlsx`);
  }

  return (
    <DataTable
      columns={tableColumns}
      rows={result.rows}
      rowKey={(row) => String(getRowKey(row))}
      total={result.total}
      query={query}
      filters={filters}
      actions={actions?.render}
      emptyText={emptyMessage}
      refresh={false}
      menuActions={[
        {
          label: 'Download CSV',
          icon: <Download className="w-3.5 h-3.5" />,
          onSelect: (keys) =>
            downloadCsv(
              exportFileName,
              shownColumns(keys).map((c) => ({ header: c.header, value: (row: T) => text(c.value(row)) })),
              result.all
            ),
        },
        { label: 'Download Excel', icon: <FileSpreadsheet className="w-3.5 h-3.5" />, onSelect: exportExcel },
      ]}
    />
  );
}
