import { afterEach, describe, expect, test } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import KSelect from '../../components/data-entry/Select/Select.vue';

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

async function openSelect(wrapper: ReturnType<typeof mount>) {
  await wrapper.find('.k-select__control').trigger('click');
  await nextTick();
}

const plainOptions = Array.from({ length: 200 }, (_, i) => ({
  label: `选项 ${i + 1}`,
  value: `v${i + 1}`,
}));

describe('KSelect 分组缩进', () => {
  test('group children are marked for indent, loose options are not', async () => {
    const wrapper = mountIn(KSelect, {
      props: {
        options: [
          { type: 'group', label: '前端', children: [{ label: 'Vue', value: 'vue' }] },
          { label: '散选项', value: 'loose' },
        ],
      },
    });
    await openSelect(wrapper);
    const wraps = [...document.querySelectorAll('.k-select__group-wrap')];
    expect(wraps).toHaveLength(2);
    expect(wraps[0].classList.contains('has-label')).toBe(true);
    expect(wraps[1].classList.contains('has-label')).toBe(false);
  });
});

describe('KSelect 过滤输入框', () => {
  test('empty filter input fills available width so placeholder is visible', async () => {
    const wrapper = mountIn(KSelect, {
      props: {
        mode: 'multiple',
        filterable: true,
        options: plainOptions.slice(0, 3),
        placeholder: '多选 + 过滤的占位文字',
      },
    });
    await openSelect(wrapper);
    const input = document.querySelector('.k-select__input') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.classList.contains('is-empty')).toBe(true);
    expect(input.getAttribute('style')).toBeNull();
    expect(input.placeholder).toBe('多选 + 过滤的占位文字');
  });
});

describe('KSelect 虚拟列表', () => {
  test('renders only the visible window and keeps total height', async () => {
    const wrapper = mountIn(KSelect, { props: { options: plainOptions, virtual: true } });
    await openSelect(wrapper);
    const rows = document.querySelectorAll('.k-select__vrow');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(40);
    const spacer = document.querySelector('.k-select__virtual') as HTMLElement;
    /* 32px 行高 + 2px 行间距 */
    expect(spacer.style.height).toBe(`${200 * 34}px`);
  });

  test('virtual mode keeps group headers and marks their children', async () => {
    const wrapper = mountIn(KSelect, {
      props: {
        virtual: true,
        options: [
          { type: 'group', label: '前端', children: [{ label: 'Vue', value: 'vue' }] },
          { label: '散选项', value: 'loose' },
        ],
      },
    });
    await openSelect(wrapper);
    expect(document.querySelector('.k-select__vrow .k-select__group')?.textContent).toBe('前端');
    expect(document.querySelector('.k-select__vrow.is-group-child .k-select__option')).toBeTruthy();
  });

  test('virtual off renders every option', async () => {
    const wrapper = mountIn(KSelect, { props: { options: plainOptions.slice(0, 10) } });
    await openSelect(wrapper);
    expect(document.querySelectorAll('.k-select__option')).toHaveLength(10);
    expect(document.querySelector('.k-select__virtual')).toBeNull();
  });
});

describe('KSelect 到顶 / 到底事件', () => {
  test('emits reachBottom and reachTop only on state transitions', async () => {
    const wrapper = mountIn(KSelect, { props: { options: plainOptions } });
    await openSelect(wrapper);
    const list = document.querySelector('.k-select__list-inner') as HTMLElement;
    expect(list).toBeTruthy();
    Object.defineProperty(list, 'clientHeight', { configurable: true, value: 100 });
    Object.defineProperty(list, 'scrollHeight', { configurable: true, value: 500 });

    list.scrollTop = 50;
    list.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.emitted('reachBottom')).toBeUndefined();
    expect(wrapper.emitted('reachTop')).toBeUndefined();

    list.scrollTop = 400;
    list.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.emitted('reachBottom')).toHaveLength(1);

    list.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.emitted('reachBottom')).toHaveLength(1);

    list.scrollTop = 0;
    list.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.emitted('reachTop')).toHaveLength(1);
  });
});