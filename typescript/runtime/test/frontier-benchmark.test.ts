import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { KNOWLEDGE_BENCHMARK, scoreBenchmarkAnswer, compareBenchmarkRuns } from '../src/knowledge/quality-benchmark.js';

const task = KNOWLEDGE_BENCHMARK[0];
const good = scoreBenchmarkAnswer(task, 'Use a type guard to narrow unknown values.');
test('comparison rejects malformed or inconsistent evidence instead of approving a fake improvement', () => {
  for (const patch of [
    { score: NaN }, { score: Infinity }, { score: '2' }, { score: -1 },
    { required_passed: 99 }, { forbidden_hits: -1 }, { passed: false },
    { id: 'unknown-task' }, { max_score: 0 }, { retrieval_error: 'false' },
    { kind: 'fictional' }, { score: 1 }
  ]) {
    const forged = { ...good, ...patch };
    assert.equal(compareBenchmarkRuns([forged], [forged]).no_regression, false, JSON.stringify(patch));
  }
});
test('malformed evidence cannot publish normalized scores', () => {
  const report = compareBenchmarkRuns([good], [{ ...good, score: Infinity }]);
  assert.equal(report.no_regression, false);
  assert.equal(report.candidate.normalized_score, null);
  assert.equal(report.delta_score, null);
});
test('offline catalog covers the fourteen requested areas without implying a score or official authorization', () => {
  const result = spawnSync(process.execPath, ['scripts/run-knowledge-benchmark.js', '--catalog'], {env: {}, encoding: 'utf8'});
  assert.equal(result.status, 0, result.stderr);
  const catalog = JSON.parse(result.stdout);
  assert.equal(catalog.areas.length, 14);
  assert.equal(new Set(catalog.areas.map(a=>a.id)).size, 14);
  for (const a of catalog.areas) {
    assert.equal(a.status, 'not_run');
    assert.equal(a.score, null);
    assert.equal(a.official, false);
    assert.ok(a.measurement.length > 10);
  }
});
test('empty, duplicate, and sparse evidence sets cannot publish measurements', () => {
  for (const invalid of [[], [good, good], Array(1), null]) {
    const report = compareBenchmarkRuns(invalid, invalid);
    assert.equal(report.no_regression, false);
    assert.equal(report.candidate.normalized_score, null);
    assert.equal(report.delta_score, null);
  }
});
