import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export function cleanUsage(rows) {
  const groups = new Map();
  for (const row of rows) {
    const record = {
      date: row.date,
      service: row.service.trim().toLowerCase(),
      region: row.region.trim().toLowerCase(),
      requests: row.requests,
      errors: row.errors,
      p95_ms: row.p95_ms,
      cost_usd: row.cost_usd,
    };
    const key = JSON.stringify([record.date, record.service, record.region]);
    if (!groups.has(key)) groups.set(key, new Map());
    groups.get(key).set(JSON.stringify(record), record);
  }
  return [...groups.values()].map(versions => {
    const record = versions.values().next().value;
    const conflict = versions.size > 1;
    return { ...record, conflict };
  });
}

export function seed() {
  const source = readFileSync('service-usage.json');
  const digest = createHash('sha256').update(source).digest('hex');
  mkdirSync('.data', { recursive: true });
  const db = new DatabaseSync('.data/usage.sqlite');
  try {
    db.exec(`
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS snapshot (digest TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS usage (
        date TEXT NOT NULL, service TEXT NOT NULL, region TEXT NOT NULL,
        requests INTEGER, errors INTEGER, conflict INTEGER NOT NULL,
        PRIMARY KEY (date, service, region)
      );
      BEGIN IMMEDIATE;
    `);
    if (db.prepare('SELECT digest FROM snapshot').get()?.digest !== digest) {
      const records = cleanUsage(JSON.parse(source));
      db.exec('DELETE FROM usage; DELETE FROM snapshot');
      const insert = db.prepare('INSERT INTO usage VALUES (?, ?, ?, ?, ?, ?)');
      for (const { date, service, region, requests, errors, conflict } of records) {
        insert.run(date, service, region, conflict ? null : requests, conflict ? null : errors, Number(conflict));
      }
      db.prepare('INSERT INTO snapshot VALUES (?)').run(digest);
    }
    db.exec('COMMIT');
  } finally {
    db.close();
  }
}

const dayMs = 86_400_000;

function shift(date, days) {
  return new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10);
}

function validDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && shift(date, 0) === date;
}

export function queryUsage(db, from, to, detailService) {
  const { earliest, latest } = db.prepare('SELECT MIN(date) AS earliest, MAX(date) AS latest FROM usage').get();
  if (!latest) return null;
  to ??= latest;
  from ??= earliest > shift(latest, -6) ? earliest : shift(latest, -6);
  if (!validDate(from) || !validDate(to) || from > to || from < earliest || to > latest) return null;
  const days = (Date.parse(to) - Date.parse(from)) / dayMs + 1;
  const previous = { from: shift(from, -days), to: shift(from, -1) };
  const rows = db.prepare(`
    SELECT service, SUM(errors) AS errors, SUM(requests) AS requests,
      COUNT(DISTINCT CASE WHEN conflict = 0 THEN date END) AS observed,
      SUM(conflict) AS conflicts, date >= ? AS current_period
    FROM usage WHERE date BETWEEN ? AND ?
    GROUP BY service, current_period
  `).all(from, previous.from, to);
  const periods = new Map(rows.map(row => [JSON.stringify([row.service, row.current_period]), row]));
  const empty = { errors: null, requests: null, observed: 0, conflicts: 0 };
  const services = db.prepare('SELECT DISTINCT service FROM usage ORDER BY service').all().map(({ service }) => {
    const current = periods.get(JSON.stringify([service, 1])) ?? empty;
    const prior = periods.get(JSON.stringify([service, 0])) ?? empty;
    const rate = current.requests > 0 ? 100 * current.errors / current.requests : null;
    const previousRate = prior.requests > 0 ? 100 * prior.errors / prior.requests : null;
    const comparable = current.observed === days && prior.observed === days && !current.conflicts && !prior.conflicts;
    const change = comparable && rate !== null && previousRate !== null ? rate - previousRate : null;
    return { service, rate, previousRate, change, errors: current.errors, current, prior };
  });
  const trend = detailService ? dailyTrend(db, detailService, previous.from, to) : null;
  return { from, to, earliest, latest, previous, days, services, trend };
}

function dailyTrend(db, service, from, to) {
  const rows = db.prepare(`
    SELECT date, SUM(requests) AS requests, SUM(errors) AS errors, SUM(conflict) AS conflicts
    FROM usage WHERE service = ? AND date BETWEEN ? AND ? GROUP BY date
  `).all(service, from, to);
  const byDate = new Map(rows.map(row => [row.date, row]));
  const points = [];
  for (let date = from; date <= to; date = shift(date, 1)) {
    const row = byDate.get(date);
    const rate = row?.requests > 0 && !row.conflicts ? 100 * row.errors / row.requests : null;
    points.push({ date, rate, errors: row?.errors ?? null, requests: row?.requests ?? null,
      status: row?.conflicts ? 'Conflicting data' : row ? 'No requests' : 'Missing data' });
  }
  return points;
}
