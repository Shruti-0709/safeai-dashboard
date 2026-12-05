import { useEffect, useState } from 'react';
import { formatDate, numbers, rate } from './format';
import type { Point, Summary } from './types';

export function ServiceTrend({
  service,
  from,
  to,
}: {
  service: string;
  from: string;
  to: string;
}) {
  const [points, setPoints] = useState<Point[] | null>(null);
  const [error, setError] = useState(false);
  const [focused, setFocused] = useState<Point | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ from, to, service });
    fetch('/api/usage?' + params, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load the trend.');
        return response.json() as Promise<Summary>;
      })
      .then((summary) => setPoints(summary.trend))
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [service, from, to]);

  const max = Math.max(0.01, ...(points ?? []).map((point) => point.rate ?? 0));
  return (
    <section
      className="mt-5 rounded-xl border border-slate-200 bg-white p-5"
      aria-label={service + ' daily trend'}
    >
      <h2 className="text-xl font-semibold">{service} daily error rate</h2>
      {error ? (
        <p role="alert">Could not load the trend.</p>
      ) : !points ? (
        <p role="status">Loading trend…</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-600">
            Each bar represents one day. Darker blue marks the selected period.
            Rust marks missing or unavailable data. Choose a bar for its request
            and error counts.
          </p>
          <div className="float-left flex h-39 flex-col justify-between text-xs text-slate-600">
            <span>{rate(max)}</span>
            <span>0%</span>
          </div>
          <div className="mt-5 ml-14 flex h-39 gap-0.5 overflow-x-auto border-b border-slate-300">
            {points.map((point) => (
              <button
                key={point.date}
                type="button"
                className="flex min-w-2 flex-1 items-end rounded-t-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-700 aria-pressed:bg-blue-100"
                aria-label={
                  formatDate(point.date) +
                  ': ' +
                  (point.rate === null ? point.status : rate(point.rate))
                }
                aria-pressed={focused?.date === point.date}
                title={
                  formatDate(point.date) +
                  ': ' +
                  (point.rate === null ? point.status : rate(point.rate))
                }
                onClick={() => setFocused(point)}
              >
                <span
                  className={
                    point.rate === null
                      ? 'w-full rounded-t-sm bg-red-800/65'
                      : point.date >= from
                        ? 'w-full rounded-t-sm bg-blue-950'
                        : 'w-full rounded-t-sm bg-blue-300'
                  }
                  style={{
                    height:
                      point.rate === null
                        ? '3px'
                        : Math.max(1, (point.rate / max) * 100) + '%',
                  }}
                />
              </button>
            ))}
          </div>
          <div className="mt-2 ml-14 flex justify-between gap-2 text-xs text-slate-600">
            <span>{formatDate(points[0].date)}</span>
            <span>{formatDate(points[points.length - 1].date)}</span>
          </div>
          {focused && (
            <p className="mt-3 text-sm text-slate-700" aria-live="polite">
              {formatDate(focused.date)} ·{' '}
              {focused.rate === null
                ? focused.status
                : rate(focused.rate) +
                  ' · ' +
                  numbers.format(focused.errors ?? 0) +
                  ' errors / ' +
                  numbers.format(focused.requests ?? 0) +
                  ' requests'}
            </p>
          )}
        </>
      )}
    </section>
  );
}
