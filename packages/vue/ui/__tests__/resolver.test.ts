import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KResolver } from '../resolver';

const uiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const indexSource = fs.readFileSync(path.join(uiRoot, 'index.ts'), 'utf8');
const resolver = KResolver();

const componentExports = [...indexSource.matchAll(
  /export \{ default as (K\w+) \} from "\.\/components\/([^"]+\.vue)"/g,
)].map(match => ({ name: match[1], file: match[2] }));

test('every barrel component resolves to an existing single-file component', () => {
  assert.ok(componentExports.length > 0);
  for (const entry of componentExports) {
    const resolved = resolver(entry.name);
    assert.ok(resolved, `${entry.name} 应被 KResolver 解析`);
    const relative = resolved.from.replace('kit/vue/ui/components/', '');
    assert.equal(relative, entry.file, `${entry.name} 的 Resolver 路径应与 barrel 一致`);
    assert.ok(
      fs.existsSync(path.join(uiRoot, 'components', relative)),
      `${entry.name} 的 Resolver 文件应存在：${relative}`,
    );
  }
});

test('resolver keeps explicit group mappings for split components', () => {
  const expected: Record<string, string> = {
    KControlGroupItem: 'data-entry/ControlGroup/ControlGroupItem.vue',
    KCardAction: 'layouts/Card/CardAction.vue',
    KTimelineItem: 'data-display/Timeline/TimelineItem.vue',
    KPickerView: 'data-entry/Picker/PickerView.vue',
    KSwipeAction: 'overlay/SwipeCell/SwipeAction.vue',
    KIndexAnchor: 'navigation/IndexBar/IndexAnchor.vue',
  };
  for (const [name, file] of Object.entries(expected)) {
    assert.equal(resolver(name)?.from, `kit/vue/ui/components/${file}`);
  }
});

test('resolver ignores non-K names', () => {
  assert.equal(resolver('Button'), undefined);
  assert.equal(resolver('k-button'), undefined);
  assert.equal(resolver('K'), undefined);
});