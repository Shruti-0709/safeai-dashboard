import { numbers, rate } from './format';
import type { Period, Service, SortMetric } from './types';

function Coverage({
  label,
  period,
  days,
}: {
  label: string;
  period: Period;
  days: number;
}) {
  if (period.observed === days && !period.conflicts) return null;
  return (
    <small className="mt-1 block font-normal text-slate-600">
      {label}: {period.observed}/{days} days
      {period.conflicts ? ' · conflicting data' : ' · missing data'}
    </small>
  );
}

type Props = {
  ordered: Service[];
  days: number;
  detail: string;
  sort: SortMetric;
  onClearFilters?: () => void;
  onSort: (metric: SortMetric) => void;
  onSelect: (service: string) => void;
};

export function ServiceTable({
  ordered,
  days,
  detail,
  sort,
  onClearFilters,
  onSort,
  onSelect,
}: Props) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[510px] border-collapse text-right tabular-nums">
        <thead className="bg-slate-100">
          <tr>
            <th
              scope="col"
              className="border-b border-slate-200 px-3 py-3 text-left"
            >
              Service
            </th>
            {(
              [
                ['rate', 'Error rate'],
                ['change', 'Change (pp)'],
                ['errors', 'Errors'],
              ] as const
            ).map(([key, label]) => (
              <th
                scope="col"
                className="border-b border-slate-200 px-3 py-3"
                key={key}
                aria-sort={sort === key ? 'descending' : undefined}
              >
                <button
                  type="button"
                  className="cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-blue-700"
                  onClick={() => onSort(key)}
                >
                  {label}
                  {sort === key && ' ↓'}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ordered.map((row) => (
            <tr key={row.service}>
              <th
                scope="row"
                className="border-b border-slate-200 px-3 py-3 text-left font-semibold"
              >
                <button
                  type="button"
                  className="cursor-pointer text-blue-900 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-700"
                  aria-expanded={detail === row.service}
                  aria-controls={
                    detail === row.service ? 'service-trend' : undefined
                  }
                  onClick={() => onSelect(row.service)}
                >
                  {row.service}
                </button>
                <Coverage
                  label="Selected period"
                  period={row.current}
                  days={days}
                />
                <Coverage
                  label="Previous period"
                  period={row.prior}
                  days={days}
                />
              </th>
              <td className="border-b border-slate-200 px-3 py-3">
                {rate(row.rate)}
              </td>
              <td
                className={
                  'border-b border-slate-200 px-3 py-3 ' +
                  (row.change !== null && row.change >= 0.005
                    ? 'text-red-800'
                    : '')
                }
              >
                {row.change === null
                  ? 'Unavailable'
                  : (row.change >= 0.005 ? '+' : '') +
                    (Math.abs(row.change) < 0.005
                      ? '0.00'
                      : row.change.toFixed(2))}
              </td>
              <td className="border-b border-slate-200 px-3 py-3">
                {row.errors === null
                  ? 'Unavailable'
                  : numbers.format(row.errors)}
              </td>
            </tr>
          ))}
          {!ordered.length && (
            <tr>
              <td className="p-3 text-left" colSpan={4}>
                No services match your filters.
                {onClearFilters && (
                  <button
                    type="button"
                    className="ml-3 cursor-pointer font-semibold text-blue-900 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-700"
                    onClick={onClearFilters}
                  >
                    Clear service filters
                  </button>
                )}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
