'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DashboardFilters } from './dashboard-filters';
import { ServiceTable } from './service-table';
import { ServiceTrend } from './service-trend';
import { formatDate, numbers, rate } from './format';
import type { Service, SortMetric, Summary } from './types';

export function Dashboard() {
  const [data, setData] = useState<Summary | null>(null);
  const [range, setRange] = useState({ from: '', to: '' });
  const [query, setQuery] = useState('');
  const [service, setService] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    if (!search.trim()) return;
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim().toLowerCase());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  function updateSearch(value: string) {
    setSearch(value);
    if (!value.trim()) setDebouncedSearch('');
  }
  const [detail, setDetail] = useState('');
  const trendAnchor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!detail || !trendAnchor.current) return;
    const anchor = trendAnchor.current;
    anchor.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    anchor.scrollIntoView({
      block: 'start',
      behavior: reducedMotion ? 'instant' : 'smooth',
    });
  }, [detail]);
  const [sort, setSort] = useState<SortMetric>('change');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/usage' + (query ? '?' + query : ''), {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            response.status === 400
              ? 'Choose a date range within the available data.'
              : 'Could not load service data.',
          );
        return response.json() as Promise<Summary>;
      })
      .then((summary) => {
        setData(summary);
        setRange({ from: summary.from, to: summary.to });
        setLoading(false);
      })
      .catch((failure: Error) => {
        if (controller.signal.aborted) return;
        setError(failure.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [query]);

  function applyRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextQuery = new URLSearchParams(range).toString();
    if (nextQuery === query) return;
    setError('');
    setLoading(true);
    setQuery(nextQuery);
  }

  const visible = (data?.services ?? []).filter(
    (row) =>
      (!service || row.service === service) &&
      row.service.includes(debouncedSearch),
  );
  const ordered = [...visible].sort(
    (a, b) =>
      (b[sort] ?? -Infinity) - (a[sort] ?? -Infinity) ||
      a.service.localeCompare(b.service),
  );
  const alert = visible.reduce<Service | undefined>(
    (highest, row) =>
      row.change !== null && row.change > (highest?.change ?? 0)
        ? row
        : highest,
    undefined,
  );

  return (
    <div>
      {error && (
        <p role="alert" className="mb-3 text-red-800">
          {error}
        </p>
      )}
      {loading && (
        <p className="mb-3 text-slate-600" role="status">
          Loading service data…
        </p>
      )}
      {data && (
        <>
          <DashboardFilters
            services={data.services}
            earliest={data.earliest}
            latest={data.latest}
            service={service}
            search={search}
            range={range}
            loading={loading}
            onService={setService}
            onSearch={updateSearch}
            onRange={setRange}
            onApply={applyRange}
          />
          <section
            className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
            aria-labelledby="results-title"
            aria-busy={loading}
          >
            <h2 className="text-xl font-semibold" id="results-title">
              Reliability overview
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {formatDate(data.from)} – {formatDate(data.to)} compared with{' '}
              {formatDate(data.previous.from)} – {formatDate(data.previous.to)}
            </p>
            {alert && (
              <aside className="mt-4 rounded border-l-4 border-blue-800 bg-blue-50 px-4 py-3">
                <strong>{alert.service} needs a closer look</strong>
                <p className="mt-1 text-sm text-slate-700">
                  Error rate rose from {rate(alert.previousRate)} to{' '}
                  {rate(alert.rate)}, with {numbers.format(alert.errors ?? 0)}{' '}
                  errors in the selected period.
                </p>
              </aside>
            )}
            <ServiceTable
              ordered={ordered}
              days={data.days}
              sort={sort}
              detail={detail}
              onClearFilters={
            service || debouncedSearch
              ? () => {
                  setService('');
                  updateSearch('');
                }
              : undefined
          }
          onSort={setSort}
              onSelect={(name) => setDetail(detail === name ? '' : name)}
            />
            <p className="mt-4 text-sm text-slate-600">
              Rates use available request counts. Changes require complete data
              in both periods. pp = percentage points.
            </p>
          </section>
          {detail && visible.some((row) => row.service === detail) && (
            <div
              id="service-trend"
              className="min-h-80 scroll-mt-5"
              ref={trendAnchor}
              tabIndex={-1}
              role="region"
              aria-label={detail + ' trend'}
            >
              <ServiceTrend
                key={detail + data.from + data.to}
                service={detail}
                from={data.from}
                to={data.to}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
