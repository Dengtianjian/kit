import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import KAvatar from '../../components/data-display/Avatar/Avatar.vue';
import KAvatarGroup from '../../components/data-display/Avatar/AvatarGroup.vue';
import KCollapse from '../../components/other/Collapse/Collapse.vue';
import KCollapseItem from '../../components/other/Collapse/CollapseItem.vue';
import KDescriptions from '../../components/data-display/Descriptions/Descriptions.vue';
import KDescriptionsItem from '../../components/data-display/Descriptions/DescriptionsItem.vue';
import KSegmented from '../../components/data-entry/Segmented/Segmented.vue';
import KFieldGroup from '../../components/data-entry/FieldGroup/FieldGroup.vue';
import KList from '../../components/data-display/List/List.vue';
import KListItem from '../../components/data-display/List/ListItem.vue';
import KTree from '../../components/data-display/Tree/Tree.vue';
import KInputTags from '../../components/data-entry/InputTags/InputTags.vue';

const wrappers: ReturnType<typeof mount>[] = [];

function mountIn(component: unknown, options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
});

describe('P6 DOM regression', () => {
  test('Avatar falls back to text and group counts overflow', async () => {
    const avatar = mountIn(KAvatar, { props: { text: 'A', size: 40 } });
    expect(avatar.find('.k-avatar__text').text()).toBe('A');
    expect((avatar.element as HTMLElement).style.getPropertyValue('--k-avatar-size')).toBe('40px');

    const group = mountIn(KAvatarGroup, {
      props: { maxCount: 2, size: 'sm' },
      slots: {
        default: () => [
          h(KAvatar, { text: 'A' }),
          h(KAvatar, { text: 'B' }),
          h(KAvatar, { text: 'C' }),
          h(KAvatar, { text: 'D' }),
        ],
      },
    });
    await nextTick();
    expect(group.findAll('.k-avatar')).toHaveLength(3);
    expect(group.find('.k-avatar-group__more').text()).toBe('+2');
    expect(group.findAll('.k-avatar__text').map(node => node.text())).toEqual(['A', 'B']);

    const hover = mountIn(KAvatarGroup, {
      props: { maxCount: 2, gap: 8, hoverExpand: true, expandMode: 'peek', hoverOffset: 3 },
      slots: {
        default: () => [h(KAvatar, { text: 'A' }), h(KAvatar, { text: 'B' }), h(KAvatar, { text: 'C' })],
      },
    });
    expect(hover.classes()).toContain('is-hoverable');
    expect(hover.classes()).toContain('is-expand-peek');
    expect(hover.attributes('style')).toContain('--k-avatar-group-hover-gap: 5px');
  });

  test('Collapse toggles accordion state and exposes aria-expanded', async () => {
    const wrapper = mountIn({
      components: { KCollapse, KCollapseItem },
      data: () => ({ active: 'a' }),
      template: `
        <KCollapse v-model:active-key="active" accordion>
          <KCollapseItem item-key="a" title="A">内容 A</KCollapseItem>
          <KCollapseItem item-key="b" title="B">内容 B</KCollapseItem>
        </KCollapse>
      `,
    });
    await nextTick();
    const triggers = wrapper.findAll('.k-collapse-item__trigger');
    expect(triggers[0].attributes('aria-expanded')).toBe('true');
    expect(triggers[1].attributes('aria-expanded')).toBe('false');
    await triggers[1].trigger('click');
    expect(triggers[0].attributes('aria-expanded')).toBe('false');
    expect(triggers[1].attributes('aria-expanded')).toBe('true');
    const contents = wrapper.findAll('.k-collapse-item__content');
    expect(contents[0].classes()).not.toContain('is-open');
    expect(contents[1].classes()).toContain('is-open');
    expect(contents[0].attributes('aria-hidden')).toBe('true');
    expect(contents[1].attributes('aria-hidden')).toBeUndefined();
  });

  test('Descriptions maps span to grid columns', async () => {
    const wrapper = mountIn({
      components: { KDescriptions, KDescriptionsItem },
      template: `
        <KDescriptions :columns="3" bordered>
          <KDescriptionsItem label="名称">如意</KDescriptionsItem>
          <KDescriptionsItem label="描述" :span="2">跨两列</KDescriptionsItem>
        </KDescriptions>
      `,
    });
    const items = wrapper.findAll('.k-descriptions-item');
    expect(items[0].attributes('style')).toContain('grid-column: span 1');
    expect(items[1].attributes('style')).toContain('grid-column: span 2');
    expect(wrapper.find('.k-descriptions__label, .k-descriptions-item__label').text()).toContain('名称');
  });

  test('Segmented selects on click and ArrowRight moves selection', async () => {
    const wrapper = mountIn(KSegmented, {
      props: {
        options: [
          { label: '日', value: 'day' },
          { label: '周', value: 'week' },
          { label: '月', value: 'month' },
        ],
        modelValue: 'day',
      },
    });
    const buttons = wrapper.findAll('.k-segmented__option');
    await buttons[1].trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['week']);
    await buttons[1].trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['month']);
  });

  test('Segmented thumb follows measured option width and offset', async () => {
    const wrapper = mountIn(KSegmented, {
      props: {
        options: [
          { label: '日', value: 'day' },
          { label: '较长的选项', value: 'week' },
          { label: '月', value: 'month' },
        ],
        modelValue: 'week',
      },
    });
    const root = wrapper.element as HTMLElement;
    root.getBoundingClientRect = () => ({ left: 0, right: 300, top: 0, bottom: 36, width: 300, height: 36, x: 0, y: 0, toJSON: () => ({}) });
    const buttons = wrapper.findAll('.k-segmented__option');
    const boxes = [
      { left: 3, width: 40 },
      { left: 45, width: 96 },
      { left: 143, width: 40 },
    ];
    buttons.forEach((button, index) => {
      button.element.getBoundingClientRect = () => ({
        left: boxes[index].left,
        right: boxes[index].left + boxes[index].width,
        top: 0, bottom: 36, width: boxes[index].width, height: 36, x: boxes[index].left, y: 0,
        toJSON: () => ({}),
      });
    });
    await wrapper.setProps({ size: 'lg' });
    await nextTick();
    const thumb = wrapper.find('.k-segmented__thumb');
    expect(thumb.attributes('style')).toContain('width: 96px');
    expect(thumb.attributes('style')).toContain('translateX(45px)');
  });

  test('FieldGroup renders legend and error message with alert role', () => {
    const wrapper = mountIn(KFieldGroup, {
      props: { label: '收货信息', required: true, status: 'error', message: '请补全' },
      slots: { default: () => h('input') },
    });
    expect(wrapper.element.tagName).toBe('FIELDSET');
    expect(wrapper.find('legend').text()).toContain('收货信息');
    expect(wrapper.find('.k-field-group__message').attributes('role')).toBe('alert');
  });

  test('List renders data, empty state and click event', async () => {
    const wrapper = mountIn(KList, {
      props: { items: [{ key: 1, title: '任务一', description: '待处理' }] },
    });
    expect(wrapper.findAll('.k-list-item')).toHaveLength(1);
    await wrapper.find('.k-list-item').trigger('click');
    expect(wrapper.emitted('itemClick')?.[0]?.[1]).toBe(0);

    const empty = mountIn(KList, { props: { items: [], emptyText: '没有记录' } });
    expect(empty.text()).toContain('没有记录');

    const manual = mountIn({
      components: { KList, KListItem },
      template: `<KList><KListItem title="自定义" clickable /></KList>`,
    });
    expect(manual.findAll('.k-list-item')).toHaveLength(1);
  });

  test('Tree expands, selects and cascades checks', async () => {
    const data = [
      { label: '父', value: 'p', children: [{ label: '子', value: 'c' }] },
    ];
    const wrapper = mountIn(KTree, {
      props: { data, checkable: true, defaultExpandAll: true },
    });
    await nextTick();
    expect(wrapper.findAll('.k-tree__node')).toHaveLength(2);
    const rows = wrapper.findAll('.k-tree__node');
    expect(rows[1].attributes('style')).toContain('padding-left: 20px');
    await rows[1].trigger('click');
    expect(wrapper.emitted('select')?.[0]?.[0]).toEqual(['c']);
    const checkbox = rows[0].find('input[type="checkbox"]');
    await checkbox.setValue(true);
    expect(wrapper.emitted('check')?.at(-1)?.[0]).toEqual(['p', 'c']);
  });

  test('InputTags adds on Enter, removes duplicate and respects max', async () => {
    const wrapper = mountIn(KInputTags, {
      props: { modelValue: [], max: 2 },
    });
    const input = wrapper.find('.k-input-tags__input');
    await input.setValue('Vue');
    await input.trigger('keydown', { key: 'Enter' });
    await nextTick();
    expect(wrapper.findAll('.k-input-tags__tag')).toHaveLength(1);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['Vue']]);

    await input.setValue('Vue');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.findAll('.k-input-tags__tag')).toHaveLength(1);
    expect(wrapper.emitted('invalid')?.[0]?.[1]).toBe('duplicate');

    await input.setValue('React');
    await input.trigger('keydown', { key: 'Enter' });
    await input.setValue('Svelte');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.findAll('.k-input-tags__tag')).toHaveLength(2);
    expect(wrapper.emitted('invalid')?.at(-1)?.[1]).toBe('max-count');
  });
});