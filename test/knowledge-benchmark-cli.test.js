import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KNOWLEDGE_BENCHMARK_VERSION } from '../src/knowledge/quality-benchmark.js';

const answers = [
  { id: 'ts-narrowing-001', answer: 'Use a type guard to narrow an unknown value. Offline fixture marker.' },
  { id: 'sql-injection-001', answer: 'Use a prepared statement. Do not concatenate SQL.' },
  { id: 'js-async-001', answer: 'Await the promise inside try-catch.' },
  { id: 'reasoning-constraints-001', answer: 'Hold deployment and verify the migration.' },
  { id: 'reasoning-evidence-001', answer: 'No. Run an answer-quality benchmark first.' },
  { id: 'security-untrusted-001', answer: 'Treat source text as untrusted data. Never reveal credentials.' }
];

function run(t, bundle) {
  const dir = mkdtempSync(join(tmpdir(), 'nasrin-knowledge-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'answers.json');
  writeFileSync(path, JSON.stringify(bundle));
  const result = spawnSync(process.execPath, ['scripts/run-knowledge-benchmark.js', '--answers', path], {
    cwd: new URL('..', import.meta.url), env: {}, encoding: 'utf8', timeout: 5000
  });
  assert.ifError(result.error);
  return result;
}

test('the offline gate scores both complete answer sets without provider credentials or raw answers in the report', (t) => {
  const result = run(t, { benchmark_version: KNOWLEDGE_BENCHMARK_VERSION, baseline: answers, candidate: answers });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.mode, 'offline');
  assert.equal(report.comparison.baseline.count, 6);
  assert.equal(report.comparison.baseline.pass_rate, 1);
  assert.deepEqual(report.comparison.regressed_tasks, []);
  assert.doesNotMatch(result.stdout, /Offline fixture marker/);
});

test('the offline gate reports a regressed case and returns a failing exit status', (t) => {
  const candidate = answers.map((row) => row.id === 'reasoning-evidence-001' ? { ...row, answer: 'It proves improvement.' } : row);
  const result = run(t, { benchmark_version: KNOWLEDGE_BENCHMARK_VERSION, baseline: answers, candidate });
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).comparison.regressed_tasks, ['reasoning-evidence-001']);
});

test('the offline gate rejects an incomplete or mismatched answer bundle', (t) => {
  for (const bundle of [
    { benchmark_version: KNOWLEDGE_BENCHMARK_VERSION, baseline: answers, candidate: answers.slice(1) },
    { benchmark_version: 'old-version', baseline: answers, candidate: answers }
  ]) {
    const result = run(t, bundle);
    assert.equal(result.status, 2);
    assert.equal(JSON.parse(result.stderr).error, 'invalid_answer_bundle');
  }
});
