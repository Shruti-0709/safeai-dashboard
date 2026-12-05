export type Period = { observed: number; conflicts: number };
export type Service = {
  service: string;
  rate: number | null;
  previousRate: number | null;
  change: number | null;
  errors: number | null;
  current: Period;
  prior: Period;
};
export type Point = {
  date: string;
  rate: number | null;
  errors: number | null;
  requests: number | null;
  status: string;
};

export type Summary = {
  from: string;
  to: string;
  earliest: string;
  latest: string;
  previous: { from: string; to: string };
  days: number;
  services: Service[];
  trend: Point[] | null;
};

export type SortMetric = 'change' | 'rate' | 'errors';
export type DateRange = { from: string; to: string };
