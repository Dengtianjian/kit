import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import KText from '../../components/general/Typography/Text.vue';
import KTitle from '../../components/general/Typography/Title.vue';
import KParagraph from '../../components/general/Typography/Paragraph.vue';

const wrappers: ReturnType<typeof mount>[] = [];

function mountIn(component: unknown, options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('Typography extras', () => {
  test('shimmer adds the antd shimmer class', () => {
    const text = mountIn(KText, { props: { shimmer: true }, slots: { default: () => '同步中' } });
    expect(text.classes()).toContain('k-typography--shimmer');

    const title = mountIn(KTitle, { props: { level: 4, shimmer: true }, slots: { default: () => '标题' } });
    expect(title.classes()).toContain('k-typography--shimmer');
  });

  test('copyable copies content and emits copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const wrapper = mountIn(KText, {
      props: { copyable: true },
      slots: { default: () => '复制这段文字' },
    });
    const button = wrapper.find('.k-typography-copy');
    expect(button.exists()).toBe(true);
    await button.trigger('click');
    await nextTick();
    expect(writeText).toHaveBeenCalledWith('复制这段文字');
    expect(wrapper.emitted('copy')?.[0]).toEqual(['复制这段文字']);
    expect(button.classes()).toContain('is-copied');
  });

  test('clicking copyable text copies without the icon', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mountIn(KText, {
      props: { copyable: true },
      slots: { default: () => '点击复制' },
    });
    await wrapper.find('.k-typography-content').trigger('click');
    await nextTick();
    expect(writeText).toHaveBeenCalledWith('点击复制');
  });

  test('copyable trigger can be icon-only or text-only', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const iconOnly = mountIn(KText, {
      props: { copyable: { trigger: 'icon' } },
      slots: { default: () => '仅按钮' },
    });
    expect(iconOnly.find('.k-typography-copy').exists()).toBe(true);
    await iconOnly.find('.k-typography-content').trigger('click');
    await nextTick();
    expect(writeText).not.toHaveBeenCalled();

    const textOnly = mountIn(KText, {
      props: { copyable: { trigger: 'text' } },
      slots: { default: () => '仅文字' },
    });
    expect(textOnly.find('.k-typography-copy').exists()).toBe(false);
    await textOnly.find('.k-typography-content').trigger('click');
    await nextTick();
    expect(writeText).toHaveBeenCalledWith('仅文字');
  });

  test('copyable text can override the copied content', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mountIn(KParagraph, {
      props: { copyable: { text: '自定义复制内容' } },
      slots: { default: () => '显示内容' },
    });
    await wrapper.find('.k-typography-copy').trigger('click');
    await nextTick();
    expect(writeText).toHaveBeenCalledWith('自定义复制内容');
  });

  test('single and multi line ellipsis classes', () => {
    const single = mountIn(KText, {
      props: { ellipsis: true },
      slots: { default: () => '很长很长的一行文字' },
    });
    expect(single.find('.k-typography-content').classes()).toContain('is-ellipsis-single');

    const multi = mountIn(KParagraph, {
      props: { ellipsis: { rows: 2 } },
      slots: { default: () => '多行文本' },
    });
    const content = multi.find('.k-typography-content');
    expect(content.classes()).toContain('is-ellipsis-multiline');
    expect((content.element as HTMLElement).style.getPropertyValue('--k-typography-ellipsis-rows')).toBe('2');
  });

  test('clicking collapsed text expands it', async () => {
    const wrapper = mountIn(KParagraph, {
      props: { ellipsis: { rows: 2, expandable: true } },
      slots: { default: () => '折叠内容' },
    });
    await wrapper.find('.k-typography-content').trigger('click');
    expect(wrapper.emitted('expand')?.[0]).toEqual([true]);
    expect(wrapper.find('.k-typography-content').classes()).not.toContain('is-ellipsis-multiline');
  });

  test('prefix/suffix and action slots render', () => {
    const wrapper = mountIn(KText, {
      props: { prefix: '¥', suffix: '元', copyable: true },
      slots: {
        default: () => '1,299',
        copy: () => '复制金额',
      },
    });
    expect(wrapper.find('.k-text__prefix').text()).toBe('¥');
    expect(wrapper.find('.k-text__suffix').text()).toBe('元');
    expect(wrapper.find('.k-typography-copy').text()).toBe('复制金额');
  });

  test('controlled expansion shows action and emits expand', async () => {
    const wrapper = mountIn(KParagraph, {
      props: { ellipsis: { rows: 2, expandable: true, expanded: true } },
      slots: { default: () => '受控展开内容' },
    });
    const action = wrapper.find('.k-typography-expand');
    expect(action.exists()).toBe(true);
    expect(action.attributes('aria-label')).toBe('收起');
    expect(action.find('svg').exists()).toBe(true);
    await action.trigger('click');
    expect(wrapper.emitted('expand')?.[0]).toEqual([false]);
  });
});