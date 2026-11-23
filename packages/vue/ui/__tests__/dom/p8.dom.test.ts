import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import Kbd from '../../components/Kbd/Kbd.vue';
import User from '../../components/User/User.vue';
import Banner from '../../components/Banner/Banner.vue';
import Marquee from '../../components/Marquee/Marquee.vue';
import ScrollArea from '../../components/ScrollArea/ScrollArea.vue';
import Masonry from '../../components/Masonry/Masonry.vue';
import BorderBeam from '../../components/BorderBeam/BorderBeam.vue';
import ContextMenu from '../../components/ContextMenu/ContextMenu.vue';
import Splitter from '../../components/Splitter/Splitter.vue';
import QRCode from '../../components/QRCode/QRCode.vue';
import Watermark from '../../components/Watermark/Watermark.vue';
import Tour from '../../components/Tour/Tour.vue';
import FloatButton from '../../components/FloatButton/FloatButton.vue';
import Listbox from '../../components/Listbox/Listbox.vue';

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

describe('P8 batch 1 static enhancements', () => {
  test('Kbd splits combos, maps modifiers and exposes group label', () => {
    const wrapper = mountIn(Kbd, { props: { value: 'Ctrl + K', separator: '+' } });
    expect(wrapper.findAll('.k-kbd__key')).toHaveLength(2);
    expect(wrapper.findAll('.k-kbd__key')[0].text()).toBe('Ctrl');
    expect(wrapper.findAll('.k-kbd__key')[1].text()).toBe('K');
    expect(wrapper.findAll('.k-kbd__separator')).toHaveLength(1);
    expect(wrapper.attributes('aria-label')).toBe('Ctrl + K');

    const keys = mountIn(Kbd, { props: { keys: ['mod', 'shift', 'esc'] } });
    expect(keys.findAll('.k-kbd__key').map(key => key.text())).toEqual(['Ctrl', 'Shift', 'Esc']);
  });

  test('User renders identity, status and emits activation', async () => {
    const wrapper = mountIn(User, {
      props: {
        name: '林小满',
        description: '产品设计',
        avatarText: '林',
        status: 'online',
        clickable: true,
      },
    });
    expect(wrapper.find('.k-user__name').text()).toBe('林小满');
    expect(wrapper.find('.k-user__description').text()).toBe('产品设计');
    expect(wrapper.find('.k-user__status').classes()).toContain('k-user__status--online');
    expect(wrapper.attributes('role')).toBe('button');
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toHaveLength(1);
    await wrapper.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('click')).toHaveLength(2);
  });

  test('Banner renders variant semantics and closes through model', async () => {
    const wrapper = mountIn(Banner, {
      props: { type: 'warning', title: '维护通知', description: '今晚 22:00 停机', closable: true, open: true },
    });
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.find('.k-banner__title').text()).toBe('维护通知');
    await wrapper.find('.k-banner__close').trigger('click');
    expect(wrapper.emitted('update:open')?.[0]).toEqual([false]);
    expect(wrapper.emitted('close')).toHaveLength(1);
    await nextTick();
    expect(wrapper.find('.k-banner').exists()).toBe(false);
  });

  test('Marquee duplicates content and maps duration', () => {
    const wrapper = mountIn(Marquee, {
      props: { text: 'K UI P8 发布', duration: 20, gap: 60, gradient: true },
      slots: { default: '<span class="marquee-content">K UI P8 发布</span>' },
    });
    expect(wrapper.findAll('.k-marquee__group')).toHaveLength(2);
    expect(wrapper.find('.k-marquee__group[aria-hidden="true"]').exists()).toBe(true);
    expect(wrapper.find('.k-marquee').classes()).toContain('has-gradient');
    expect(wrapper.find('.k-marquee').attributes('style')).toContain('--k-marquee-duration: 20s');
    expect(wrapper.find('.k-marquee').attributes('style')).toContain('--k-marquee-gap: 60px');
  });

  test('ScrollArea exposes a focusable viewport and max height', () => {
    const wrapper = mountIn(ScrollArea, {
      props: { maxHeight: 200, ariaLabel: '日志列表' },
      slots: { default: '<div style="height: 800px">内容</div>' },
    });
    expect(wrapper.find('.k-scroll-area__viewport').attributes('tabindex')).toBe('0');
    expect(wrapper.find('.k-scroll-area__viewport').attributes('aria-label')).toBe('日志列表');
    expect(wrapper.find('.k-scroll-area').attributes('style')).toContain('--k-scroll-area-max-height: 200px');
    expect(wrapper.find('.k-scroll-area__shadow--start').exists()).toBe(true);
  });

  test('Masonry renders data items, columns and click payload', async () => {
    const wrapper = mountIn(Masonry, {
      props: { items: ['a', 'b', 'c'], columns: 2, gap: 24, itemKey: (_item: unknown, index: number) => `k-${index}` },
    });
    expect(wrapper.findAll('.k-masonry__item')).toHaveLength(3);
    expect(wrapper.find('.k-masonry').attributes('style')).toContain('column-count: 2');
    expect(wrapper.find('.k-masonry').attributes('style')).toContain('--k-masonry-gap: 24px');
    await wrapper.findAll('.k-masonry__item')[1].trigger('click');
    expect(wrapper.emitted('itemClick')?.[0]?.[0]).toBe('b');
    expect(wrapper.emitted('itemClick')?.[0]?.[1]).toBe(1);
  });

  test('BorderBeam toggles beam and exposes color variables', () => {
    const wrapper = mountIn(BorderBeam, {
      props: { size: 3, duration: 4, color: ['#f00', '#0f0'], radius: 12 },
      slots: { default: '<div class="beam-content">内容</div>' },
    });
    expect(wrapper.find('.k-border-beam__beam').exists()).toBe(true);
    expect(wrapper.find('.k-border-beam').attributes('style')).toContain('--k-border-beam-size: 3px');
    expect(wrapper.find('.k-border-beam').attributes('style')).toContain('--k-border-beam-color-a: #f00');
    const inactive = mountIn(BorderBeam, { props: { active: false } });
    expect(inactive.find('.k-border-beam__beam').exists()).toBe(false);
    const paused = mountIn(BorderBeam, { props: { paused: true } });
    expect(paused.find('.k-border-beam__beam').exists()).toBe(true);
    expect(paused.classes()).toContain('is-paused');
  });
});

describe('P8 batch 2 interaction enhancements', () => {
  test('ContextMenu opens on contextmenu and selects an item', async () => {
    const wrapper = mountIn(ContextMenu, {
      props: {
        items: [
          { key: 'copy', label: '复制', shortcut: '⌘C' },
          { divider: true },
          { key: 'delete', label: '删除', danger: true },
        ],
      },
      slots: { default: '<div class="menu-target">右键我</div>' },
    });
    await wrapper.find('.k-context-menu__trigger').trigger('contextmenu', { clientX: 40, clientY: 60 });
    await nextTick();
    const menu = document.querySelector('.k-context-menu');
    expect(menu).not.toBeNull();
    expect(document.querySelectorAll('.k-context-menu__item')).toHaveLength(2);
    expect(document.querySelector('.k-context-menu__divider')).not.toBeNull();
    expect(wrapper.emitted('open')?.[0]?.[0]).toEqual({ x: 40, y: 60 });

    (document.querySelectorAll('.k-context-menu__item')[0] as HTMLButtonElement).click();
    await nextTick();
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'copy' });
    expect(document.querySelector('.k-context-menu')).toBeNull();
  });

  test('Splitter resizes through keyboard and keeps aria values in sync', async () => {
    const wrapper = mountIn(Splitter, {
      props: { modelValue: [50, 50], panels: [{ key: 'left' }, { key: 'right' }] },
      slots: {
        panel: ({ index }: { index: number }) => `面板 ${index + 1}`,
      },
    });
    expect(wrapper.findAll('.k-splitter__panel')).toHaveLength(2);
    const gutter = wrapper.find('.k-splitter__gutter');
    expect(gutter.attributes('role')).toBe('separator');
    expect(gutter.attributes('aria-valuenow')).toBe('50');
    await gutter.trigger('keydown', { key: 'ArrowRight' });
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual([52, 48]);
    expect(wrapper.emitted('resize')?.[0]?.[0]).toEqual([52, 48]);
    expect(wrapper.findAll('.k-splitter__gutter')[0].attributes('aria-valuenow')).toBe('52');
  });

  test('QRCode encodes short content and reports overflow', () => {
    const wrapper = mountIn(QRCode, { props: { value: 'https://ruyi.dev', level: 'M' } });
    expect(wrapper.find('.k-qrcode__svg').exists()).toBe(true);
    expect(wrapper.find('.k-qrcode__modules').attributes('d')?.length).toBeGreaterThan(0);
    const viewBox = wrapper.find('.k-qrcode__svg').attributes('viewBox');
    expect(viewBox).toBe('0 0 33 33');

    const overflow = mountIn(QRCode, { props: { value: 'x'.repeat(600), level: 'H' } });
    expect(overflow.find('.k-qrcode__error').text()).toContain('无法生成二维码');
  });

  test('Watermark renders and keeps content interactive', async () => {
    const originalContext = HTMLCanvasElement.prototype.getContext;
    const originalData = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.getContext = (() => ({
      scale() {},
      translate() {},
      rotate() {},
      fillText() {},
      drawImage() {},
      font: '',
      fillStyle: '',
      textAlign: '',
      textBaseline: '',
      globalAlpha: 1,
    })) as never;
    HTMLCanvasElement.prototype.toDataURL = (() => 'data:image/png;base64,watermark') as never;
    try {
      const wrapper = mountIn(Watermark, {
        props: { text: '内部资料', gap: [100, 80], rotate: -30 },
        slots: { default: '<button class="inside">操作</button>' },
      });
      expect(wrapper.find('.k-watermark').exists()).toBe(true);
      expect(wrapper.find('.inside').exists()).toBe(true);
      await nextTick();
      expect(wrapper.find('.k-watermark__layer').exists()).toBe(true);
      expect(wrapper.find('.k-watermark__layer').attributes('style')).toContain('watermark');

      const fullscreen = mountIn(Watermark, { props: { text: '全屏', fullscreen: true } });
      await nextTick();
      expect(fullscreen.find('.k-watermark__layer').classes()).toContain('is-fullscreen');
    } finally {
      HTMLCanvasElement.prototype.getContext = originalContext;
      HTMLCanvasElement.prototype.toDataURL = originalData;
    }
  });

  test('Tour advances, finishes and closes', async () => {
    const target = document.createElement('button');
    target.id = 'tour-target';
    document.body.appendChild(target);
    const wrapper = mountIn(Tour, {
      props: {
        open: true,
        current: 0,
        steps: [
          { title: '第一步', description: '先看这里', target: '#tour-target' },
          { title: '第二步', description: '再看那里' },
        ],
      },
    });
    await nextTick();
    await nextTick();
    expect(document.querySelector('.k-tour__title')?.textContent).toContain('第一步');
    expect(document.querySelector('.k-tour__progress')?.textContent).toContain('1 / 2');

    (document.querySelector('.k-tour__button--primary') as HTMLButtonElement).click();
    await nextTick();
    expect(wrapper.emitted('change')?.[0]?.[0]).toBe(1);
    expect(document.querySelector('.k-tour__title')?.textContent).toContain('第二步');
    expect(document.querySelector('.k-tour__button--primary')?.textContent).toContain('完成');

    (document.querySelector('.k-tour__button--primary') as HTMLButtonElement).click();
    await nextTick();
    expect(wrapper.emitted('finish')).toHaveLength(1);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });

  test('FloatButton opens menu and emits selection', async () => {
    const wrapper = mountIn(FloatButton, {
      props: {
        items: [
          { key: 'a', label: '新建' },
          { key: 'b', label: '导入', disabled: true },
        ],
        badge: 2,
      },
    });
    expect(document.querySelector('.k-float-button__badge')?.textContent).toContain('2');
    (document.querySelector('.k-float-button__button') as HTMLButtonElement).click();
    await nextTick();
    expect(document.querySelectorAll('.k-float-button__menu-item')).toHaveLength(2);
    expect(wrapper.emitted('openChange')?.[0]).toEqual([true]);

    (document.querySelectorAll('.k-float-button__menu-item')[0] as HTMLButtonElement).click();
    await nextTick();
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'a' });
    expect(document.querySelector('.k-float-button__menu')).toBeNull();
  });

  test('FloatButton drags, snaps and suppresses the drag click', async () => {
    const wrapper = mountIn(FloatButton, { props: { draggable: true, offset: [24, 24] } });
    await nextTick();
    const root = document.querySelector('.k-float-button') as HTMLElement;
    const button = document.querySelector('.k-float-button__button') as HTMLButtonElement;

    button.dispatchEvent(new MouseEvent('pointerdown', { clientX: 100, clientY: 100, button: 0, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 200, clientY: 200, bubbles: true }));
    await nextTick();
    expect(root.classList.contains('is-dragging')).toBe(true);
    window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    await nextTick();
    expect(root.classList.contains('is-dragging')).toBe(false);
    expect(root.style.left).toBe('24px');
    expect(wrapper.emitted('dragEnd')?.[0]?.[0]).toMatchObject({ x: 24, y: 100 });
    expect(wrapper.emitted('update:coordinate')?.at(-1)?.[0]).toMatchObject({ x: 24, y: 100 });

    button.click();
    expect(wrapper.emitted('click')).toBeUndefined();
  });

  test('FloatButton supports content, link mode and object badges', async () => {
    const wrapper = mountIn(FloatButton, {
      props: {
        href: '/help',
        target: '_blank',
        content: '帮助',
        shape: 'square',
        badge: { count: 120, overflowCount: 99, color: 'rgb(1, 2, 3)' },
      },
    });
    await nextTick();
    const link = document.querySelector('.k-float-button__button') as HTMLAnchorElement;
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/help');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(document.querySelector('.k-float-button__description')?.textContent).toContain('帮助');
    expect(document.querySelector('.k-float-button__badge')?.textContent).toContain('99+');
    expect((document.querySelector('.k-float-button__badge') as HTMLElement).style.background).toContain('rgb(1, 2, 3)');

    const dot = mountIn(FloatButton, { props: { badge: { dot: true } } });
    await nextTick();
    expect(document.querySelectorAll('.k-float-button__badge.is-dot')).toHaveLength(1);
    expect(dot.exists()).toBe(true);
    expect(wrapper.exists()).toBe(true);
  });

  test('Listbox supports click, keyboard and multiple selection', async () => {
    const wrapper = mountIn(Listbox, {
      props: {
        options: [
          { label: '苹果', value: 'apple' },
          { label: '香蕉', value: 'banana', disabled: true },
          { label: '樱桃', value: 'cherry' },
        ],
        modelValue: 'apple',
      },
    });
    expect(wrapper.findAll('.k-listbox__option')[0].attributes('aria-selected')).toBe('true');
    await wrapper.findAll('.k-listbox__option')[2].trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['cherry']);
    expect(wrapper.emitted('change')?.[0]).toEqual(['cherry']);

    const multiple = mountIn(Listbox, {
      props: {
        multiple: true,
        modelValue: ['apple'],
        options: [
          { label: '苹果', value: 'apple' },
          { label: '樱桃', value: 'cherry' },
        ],
      },
    });
    await multiple.findAll('.k-listbox__option')[1].trigger('click');
    expect(multiple.emitted('update:modelValue')?.[0]?.[0]).toEqual(['apple', 'cherry']);
    await multiple.findAll('.k-listbox__option')[0].trigger('click');
    expect(multiple.emitted('update:modelValue')?.[1]?.[0]).toEqual(['cherry']);

    const keyboard = mountIn(Listbox, {
      props: {
        options: [
          { label: 'Alpha', value: 1 },
          { label: 'Beta', value: 2 },
        ],
      },
    });
    const list = keyboard.find('.k-listbox__list');
    await list.trigger('focus');
    await list.trigger('keydown', { key: 'ArrowDown' });
    await list.trigger('keydown', { key: 'Enter' });
    expect(keyboard.emitted('update:modelValue')?.[0]).toEqual([2]);
  });
});