import type { FormEvent } from 'react';
import type { DateRange, Service } from './types';

const fieldClass =
  'min-h-10 min-w-0 rounded-md border border-slate-400 bg-white px-2.5 py-1.5 font-normal focus-visible:outline-2 focus-visible:outline-blue-700';

type Props = {
  services: Service[];
  earliest: string;
  latest: string;
  service: string;
  search: string;
  range: DateRange;
  loading: boolean;
  onService: (service: string) => void;
  onSearch: (search: string) => void;
  onRange: (range: DateRange) => void;
  onApply: (event: FormEvent<HTMLFormElement>) => void;
};

export function DashboardFilters({
  services,
  earliest,
  latest,
  service,
  search,
  range,
  loading,
  onService,
  onSearch,
  onRange,
  onApply,
}: Props) {
  return (
    <section
      className="mb-5 flex flex-wrap justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      aria-label="Dashboard filters"
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1.5 text-sm font-semibold">
          Service
          <select
            className={fieldClass}
            value={service}
            onChange={(event) => onService(event.target.value)}
          >
            <option value="">All services</option>
            {services.map((row) => (
              <option key={row.service}>{row.service}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          Search services
          <input
            className={fieldClass}
            type="search"
            placeholder="Search by name"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </label>
      </div>
      <form className="flex flex-wrap items-end gap-3" onSubmit={onApply}>
        <label className="grid gap-1.5 text-sm font-semibold">
          From
          <input
            className={fieldClass}
            type="date"
            required
            min={earliest}
            max={range.to || latest}
            value={range.from}
            onChange={(event) =>
              onRange({ ...range, from: event.target.value })
            }
          />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          To
          <input
            className={fieldClass}
            type="date"
            required
            min={range.from || earliest}
            max={latest}
            value={range.to}
            onChange={(event) => onRange({ ...range, to: event.target.value })}
          />
        </label>
        <button
          className="min-h-10 cursor-pointer rounded-md bg-blue-950 px-4 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60"
          disabled={loading}
        >
          Apply dates
        </button>
      </form>
    </section>
  );
}
