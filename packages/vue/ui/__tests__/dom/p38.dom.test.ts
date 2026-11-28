import { afterEach, describe, expect, test, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import KMentions from '../../components/data-entry/Mentions/Mentions.vue';
import type { KMentionsOption } from '../../components/data-entry/Mentions/Mentions.vue';
import KForm from '../../components/data-entry/Form/Form.vue';
import KFormItem from '../../components/data-entry/Form/FormItem.vue';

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

async function typeAt(text: string) {
  const ta = document.querySelector('.k-mentions textarea') as HTMLTextAreaElement;
  ta.value = text;
  ta.setSelectionRange(text.length, text.length);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  await flushPromises();
  await nextTick();
}

function makeOptions(count: number): KMentionsOption[] {
  return Array.from({ length: count }, (_, i) => ({
    label: `成员 ${i + 1}`,
    value: `user-${i + 1}`,
  }));
}

describe('KMentions 触发器', () => {
  test('default trigger is KInput and opens from typing @', async () => {
    mountIn(KMentions, { props: { modelValue: '', options: makeOptions(3) } });
    expect(document.querySelector('.k-mentions .k-input textarea')).toBeTruthy();
    await typeAt('请 @');
    expect(document.querySelectorAll('.k-mentions__option')).toHaveLength(3);
    expect(document.querySelector('.k-mentions textarea')?.getAttribute('aria-expanded')).toBe('true');
  });

  test('default KInput inherits the KForm variant', () => {
    mountIn({
      setup: () => () => h(KForm, { variant: 'filled' }, () => h(KFormItem, null, () => h(KMentions, { modelValue: '', options: [] }))),
    });
    expect(document.querySelector('.k-mentions .k-input--filled')).toBeTruthy();
  });

  test('#trigger slot: native textarea auto-detected for caret and insertion', async () => {
    mountIn(KMentions, {
      props: { modelValue: '', options: makeOptions(2) },
      slots: {
        trigger: () => h('textarea', { class: 'custom-trigger' }),
      },
    });
    const ta = document.querySelector('.custom-trigger') as HTMLTextAreaElement;
    ta.value = '请 @';
    ta.setSelectionRange(3, 3);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    expect(document.querySelectorAll('.k-mentions__option')).toHaveLength(2);
    expect(ta.getAttribute('role')).toBe('combobox');

    ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await flushPromises();
    expect(ta.value).toBe('请 @成员 1 ');
  });

  test('#trigger slot: contenteditable gets text insertion', async () => {
    mountIn(KMentions, {
      props: { modelValue: '', options: makeOptions(2) },
      slots: {
        trigger: () => h('div', { class: 'custom-ce', contenteditable: 'true' }, '请 @'),
      },
    });
    const ce = document.querySelector('.custom-ce') as HTMLElement;
    ce.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    expect(document.querySelectorAll('.k-mentions__option')).toHaveLength(2);
    ce.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await flushPromises();
    expect(ce.textContent).toBe('请 @成员 1 ');
  });
});

describe('KMentions 头部 / 脚部插槽', () => {
  test('header and footer render outside the scroll list', async () => {
    mountIn(KMentions, {
      props: { modelValue: '', options: makeOptions(3) },
      slots: {
        header: () => '选择成员',
        footer: () => 'Enter 选中',
      },
    });
    await typeAt('@');
    const header = document.querySelector('.k-mentions__header');
    const footer = document.querySelector('.k-mentions__footer');
    expect(header?.textContent).toBe('选择成员');
    expect(footer?.textContent).toBe('Enter 选中');
    expect(document.querySelector('.k-mentions__list .k-mentions__header')).toBeNull();
    expect(document.querySelector('.k-mentions__list .k-mentions__footer')).toBeNull();
  });
});

describe('KMentions 选项插槽', () => {
  test('custom #option replaces the default label/value row', async () => {
    mountIn(KMentions, {
      props: { modelValue: '', options: makeOptions(2) },
      slots: {
        option: ({ option }: { option: KMentionsOption }) => h('span', { class: 'custom-option' }, `头像 ${option.label}`),
      },
    });
    await typeAt('@');
    const custom = document.querySelectorAll('.custom-option');
    expect(custom).toHaveLength(2);
    expect(custom[0].textContent).toBe('头像 成员 1');
    expect(document.querySelector('.k-mentions__option-label')).toBeNull();
  });
});

describe('KMentions 触底', () => {
  test('emits reachBottom only when entering the bottom state', async () => {
    const wrapper = mountIn(KMentions, { props: { modelValue: '', options: makeOptions(50) } });
    await typeAt('@');
    const list = document.querySelector('.k-mentions__list') as HTMLElement;
    expect(list).toBeTruthy();
    Object.defineProperty(list, 'clientHeight', { configurable: true, value: 100 });
    Object.defineProperty(list, 'scrollHeight', { configurable: true, value: 500 });

    list.scrollTop = 50;
    list.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.emitted('reachBottom')).toBeUndefined();

    list.scrollTop = 400;
    list.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.emitted('reachBottom')).toHaveLength(1);

    list.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.emitted('reachBottom')).toHaveLength(1);

    list.scrollTop = 100;
    list.dispatchEvent(new Event('scroll'));
    list.scrollTop = 400;
    list.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.emitted('reachBottom')).toHaveLength(2);
  });
});

describe('KMentions 虚拟列表', () => {
  test('renders only a window of rows and keeps full spacer height', async () => {
    mountIn(KMentions, { props: { modelValue: '', options: makeOptions(1000), virtual: true } });
    await typeAt('@');
    const spacer = document.querySelector('.k-mentions__virtual') as HTMLElement;
    expect(spacer).toBeTruthy();
    expect(spacer.style.height).toBe('38000px');
    const rows = document.querySelectorAll('.k-mentions__vrow');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(40);
  });

  test('without virtual every option is rendered', async () => {
    mountIn(KMentions, { props: { modelValue: '', options: makeOptions(60) } });
    await typeAt('@');
    expect(document.querySelector('.k-mentions__virtual')).toBeNull();
    expect(document.querySelectorAll('.k-mentions__option')).toHaveLength(60);
  });
});

describe('KMentions 异步加载', () => {
  test('shows loading then renders remote options', async () => {
    let resolveFetch!: (list: KMentionsOption[]) => void;
    const fetchOptions = vi.fn((pattern: string) => new Promise<KMentionsOption[]>((resolve) => {
      resolveFetch = () => resolve([{ label: `远程 ${pattern}`, value: `remote-${pattern}` }]);
    }));
    mountIn(KMentions, { props: { modelValue: '', fetchOptions, debounce: 0 } });
    await typeAt('@张');
    await vi.waitFor(() => expect(fetchOptions).toHaveBeenCalledWith('张'));
    expect(document.querySelector('.k-mentions__empty')?.textContent).toContain('加载中');
    resolveFetch([]);
    await flushPromises();
    expect(document.querySelectorAll('.k-mentions__option')).toHaveLength(1);
    expect(document.querySelector('.k-mentions__option-label')?.textContent).toBe('远程 张');
  });

  test('drops stale responses when typing continues', async () => {
    const resolvers: ((list: KMentionsOption[]) => void)[] = [];
    const fetchOptions = vi.fn((pattern: string) => new Promise<KMentionsOption[]>((resolve) => {
      resolvers.push(() => resolve([{ label: `结果 ${pattern}`, value: `r-${pattern}` }]));
    }));
    mountIn(KMentions, { props: { modelValue: '', fetchOptions, debounce: 0 } });

    await typeAt('@a');
    await new Promise(resolve => setTimeout(resolve, 10));
    await typeAt('@b');
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(resolvers).toHaveLength(2);

    resolvers[1]([]);
    await flushPromises();
    resolvers[0]([]);
    await flushPromises();

    expect(document.querySelector('.k-mentions__option-label')?.textContent).toBe('结果 b');
  });
});
describe('KMentions 业务侧 loading', () => {
  test('external loading drives empty placeholder and trailing loading row', async () => {
    const wrapper = mountIn(KMentions, { props: { modelValue: '', options: [], loading: true } });
    await typeAt('@');
    expect(document.querySelector('.k-mentions__empty')?.textContent).toContain('加载中');
    await wrapper.setProps({ options: makeOptions(3) });
    await flushPromises();
    expect(document.querySelectorAll('.k-mentions__option')).toHaveLength(3);
    expect(document.querySelector('.k-mentions__loading')?.textContent).toContain('加载中');
    await wrapper.setProps({ loading: false });
    await flushPromises();
    expect(document.querySelector('.k-mentions__loading')).toBeNull();
  });
});
