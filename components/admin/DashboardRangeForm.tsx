'use client';

import { DateField } from '@buildframe/ui';

// The dashboard's custom date range. A plain GET form, so the range is in the URL.
export function DashboardRangeForm({ from, to, active }: { from?: string; to?: string; active: boolean }) {
  return (
    <form action="/admin/dashboard" method="get" className="order-last flex w-full items-start gap-1.5 sm:order-none sm:w-auto">
      <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
        <DateField name="from" aria-label="From date" defaultValue={from} max={to} required />
      </div>
      <span className="text-[11px] text-slate-400 py-2.5">to</span>
      <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
        <DateField name="to" aria-label="To date" defaultValue={to} min={from} required />
      </div>
      <button
        type="submit"
        className={`px-2.5 py-2.5 rounded-md text-[11px] font-bold transition-colors ${
          active ? 'bg-primary-600 text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
        }`}
      >
        Apply
      </button>
    </form>
  );
}
