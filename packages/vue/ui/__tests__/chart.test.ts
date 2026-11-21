import test from 'node:test';
import assert from 'node:assert/strict';
import { areaPath, linePath, niceDomain, pieArcs } from '../utils/chart.ts';

test('niceDomain produces zero-based ticks and honors explicit bounds', () => {
  const auto = niceDomain([0, 23, 78], { count: 5 });
  assert.equal(auto.min, 0);
  assert.ok(auto.max >= 78);
  assert.equal(auto.ticks[0], auto.min);
  assert.ok(Math.abs(auto.ticks.at(-1)! - auto.max) < 0.0001);

  const fixed = niceDomain([10, 20], { min: 0, max: 40, count: 5 });
  assert.deepEqual(fixed.ticks, [0, 10, 20, 30, 40]);
});

test('line and area paths keep point count and close the area', () => {
  const points: [number, number][] = [[0, 10], [10, 0], [20, 5]];
  assert.equal(linePath(points).match(/[ML]/g)?.length, 3);
  assert.ok(linePath(points, true).includes('C'));
  assert.ok(areaPath(points, 20).endsWith('Z'));
});

test('pieArcs sums to full circle and skips zero values', () => {
  const arcs = pieArcs([10, 0, 20, 30], { cx: 50, cy: 50, radius: 40 });
  assert.equal(arcs.length, 3);
  const total = arcs.reduce((sum, arc) => sum + arc.percent, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
  assert.ok(arcs.every((arc) => arc.path.startsWith('M') && arc.path.endsWith('Z')));
});
