import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { cleanUsage, queryUsage } from '../lib/usage.mjs';

test('collapses identical records and flags conflicting normalized records', () => {
  const raw = JSON.parse(readFileSync(new URL('../service-usage.json', import.meta.url)));
  const clean = cleanUsage(raw);
  assert.equal(clean.filter(row => row.date === '2026-10-12' && row.service === 'payments-api').length, 1);
  const conflicts = clean.filter(row => row.conflict);
  assert.deepEqual(conflicts.map(({ date, service }) => [date, service]), [['2026-10-19', 'payments-api']]);
  assert.equal(clean.some(row => row.date === '2026-10-19' && row.service === 'web-gateway'), false);
});

test('uses weighted counts and suppresses changes for missing or conflicted days', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(`
      CREATE TABLE usage (date TEXT, service TEXT, requests INTEGER, errors INTEGER, conflict INTEGER);
      INSERT INTO usage VALUES
        ('2026-10-01','search',100,10,0), ('2026-10-02','search',900,0,0),
        ('2026-10-03','search',100,20,0), ('2026-10-04','search',900,0,0),
        ('2026-10-01','payments',100,10,0), ('2026-10-02','payments',NULL,NULL,1),
        ('2026-10-03','payments',100,20,0), ('2026-10-04','payments',900,0,0),
        ('2026-10-04','new-service',100,5,0);
    `);
    const result = queryUsage(db, '2026-10-03', '2026-10-04');
    assert.equal(result.services.length, 3);
    const [newService, payments, search] = result.services;
    assert.equal(search.rate, 2);
    assert.equal(search.previousRate, 1);
    assert.equal(search.change, 1);
    assert.equal(payments.change, null);
    assert.equal(payments.prior.observed, 1);
    assert.equal(payments.prior.conflicts, 1);
    assert.equal(newService.rate, 5);
    assert.equal(newService.change, null);
    assert.equal(queryUsage(db, '2026-10-31', '2026-10-31'), null);
  } finally {
    db.close();
  }
});
