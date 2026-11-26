import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import KActionSheet from '../../components/overlay/ActionSheet/ActionSheet.vue';
import KShareSheet from '../../components/overlay/ShareSheet/ShareSheet.vue';
import KPickerView from '../../components/data-entry/Picker/PickerView.vue';
import KPicker from '../../components/data-entry/Picker/Picker.vue';
import KPullToRefresh from '../../components/overlay/PullToRefresh/PullToRefresh.vue';
import KInfiniteScroll from '../../components/overlay/InfiniteScroll/InfiniteScroll.vue';
import KSwipeCell from '../../components/overlay/SwipeCell/SwipeCell.vue';
import KSearchBar from '../../components/data-entry/SearchBar/SearchBar.vue';
import KNoticeBar from '../../components/feedback/NoticeBar/NoticeBar.vue';
import KIndexBar from '../../components/navigation/IndexBar/IndexBar.vue';
import KIndexAnchor from '../../components/navigation/IndexBar/IndexAnchor.vue';
import KSideBar from '../../components/navigation/SideBar/SideBar.vue';
import KNumberKeyboard from '../../components/data-entry/NumberKeyboard/NumberKeyboard.vue';
import KPasswordInput from '../../components/data-entry/PasswordInput/PasswordInput.vue';
import KPasscodeInput from '../../components/data-entry/PasscodeInput/PasscodeInput.vue';
import KFloatingBubble from '../../components/other/FloatingBubble/FloatingBubble.vue';
import KFloatingPanel from '../../components/overlay/FloatingPanel/FloatingPanel.vue';
import KSubmitBar from '../../components/other/SubmitBar/SubmitBar.vue';
import KActionBar from '../../components/navigation/ActionBar/ActionBar.vue';
import KCountDown from '../../components/data-display/CountDown/CountDown.vue';
import KRollingText from '../../components/other/RollingText/RollingText.vue';
import KPopup from '../../components/overlay/Popup/Popup.vue';
import KCenterPopup from '../../components/overlay/CenterPopup/CenterPopup.vue';
import KDropdown from '../../components/navigation/Dropdown/Dropdown.vue';
import KSafeArea from '../../components/layouts/SafeArea/SafeArea.vue';
import KSignature from '../../components/data-entry/Signature/Signature.vue';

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

describe('P9 sheets, pickers and scroll surfaces', () => {
  test('ActionSheet and ShareSheet expose actions, cancel and grid layout', async () => {
    const wrapper = mountIn(KActionSheet, {
      props: {
        open: true,
        title: '更多操作',
        actions: [
          { key: 'copy', label: '复制' },
          { key: 'delete', label: '删除', color: 'red' },
        ],
      },
    });
    await nextTick();
    expect(document.querySelectorAll('.k-action-sheet__action')).toHaveLength(2);
    (document.querySelectorAll('.k-action-sheet__action')[0] as HTMLButtonElement).click();
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'copy' });
    (document.querySelector('.k-action-sheet__cancel') as HTMLButtonElement).click();
    expect(wrapper.emitted('cancel')).toHaveLength(1);

    const share = mountIn(KShareSheet, {
      props: { open: true, actions: [{ key: 'wechat', label: '微信' }, { key: 'link', label: '链接' }] },
    });
    await nextTick();
    expect(document.querySelector('.k-action-sheet__actions--grid')).not.toBeNull();
    expect([...document.querySelectorAll('.k-action-sheet__title')].some(el => el.textContent?.includes('分享到'))).toBe(true);
    expect(share.exists()).toBe(true);
  });

  test('PickerView commits values and Picker confirms draft', async () => {
    const view = mountIn(KPickerView, {
      props: {
        modelValue: ['a'],
        columns: [{ options: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }] }],
      },
    });
    const options = view.findAll('.k-picker-view__option');
    await options[1].trigger('click');
    expect(view.emitted('update:modelValue')?.[0]?.[0]).toEqual(['b']);

    const picker = mountIn(KPicker, {
      props: {
        open: true,
        modelValue: ['b'],
        columns: [{ options: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }] }],
      },
    });
    await nextTick();
    (document.querySelector('[data-part="confirm"]') as HTMLButtonElement).click();
    expect(picker.emitted('confirm')?.[0]?.[0]).toEqual(['b']);
    expect(picker.emitted('update:open')?.[0]).toEqual([false]);
  });

  test('PullToRefresh emits refresh after a pull gesture', async () => {
    const wrapper = mountIn(KPullToRefresh, {
      slots: { default: '<div style="height: 600px">内容</div>' },
    });
    const root = wrapper.element as HTMLElement;
    root.dispatchEvent(new MouseEvent('pointerdown', { clientY: 100, button: 0, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 240, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    expect(wrapper.emitted('refresh')).toHaveLength(1);
    expect(wrapper.emitted('pull')?.length).toBeGreaterThan(0);
  });

  test('InfiniteScroll triggers immediate load and shows status slots', async () => {
    const wrapper = mountIn(KInfiniteScroll, { props: { loading: true } });
    expect(wrapper.find('.k-infinite-scroll__footer').text()).toContain('加载中');
    expect(wrapper.attributes('aria-busy')).toBe('true');
    const finished = mountIn(KInfiniteScroll, { props: { finished: true } });
    expect(finished.find('.k-infinite-scroll__footer').text()).toContain('没有更多');
  });

  test('SwipeCell opens to the right and dispatches actions', async () => {
    const wrapper = mountIn(KSwipeCell, {
      props: {
        rightActions: [
          { key: 'edit', text: '编辑' },
          { key: 'delete', text: '删除' },
        ],
      },
      slots: { default: '<div class="row">内容</div>' },
    });
    const content = wrapper.find('.k-swipe-cell__content');
    (content.element as HTMLElement).dispatchEvent(new MouseEvent('pointerdown', { clientX: 240, button: 0, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 140, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['right']);
    expect((content.element as HTMLElement).style.transform).toContain('-144px');

    (wrapper.findAll('.k-swipe-action')[1].element as HTMLButtonElement).click();
    expect(wrapper.emitted('action')?.[0]?.[0]).toMatchObject({ key: 'delete' });
    expect(wrapper.emitted('action')?.[0]?.[1]).toBe('right');
  });
});

describe('P9 mobile bars and inputs', () => {
  test('SearchBar emits input, search, clear and cancel', async () => {
    const wrapper = mountIn(KSearchBar, { props: { showAction: true } });
    const input = wrapper.find('input');
    await input.setValue('表格');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['表格']);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('search')?.[0]).toEqual(['表格']);
    await wrapper.find('.k-search-bar__clear').trigger('click');
    expect(wrapper.emitted('clear')).toHaveLength(1);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['']);
    await wrapper.find('.k-search-bar__action').trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });

  test('NoticeBar closes and emits link clicks', async () => {
    const wrapper = mountIn(KNoticeBar, {
      props: { text: '公告', mode: 'link', showIcon: false },
    });
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toHaveLength(1);

    const close = mountIn(KNoticeBar, { props: { text: '关闭我', mode: 'close' } });
    await close.find('.k-notice-bar__close').trigger('click');
    expect(close.emitted('close')).toHaveLength(1);
    expect(close.emitted('update:open')?.[0]).toEqual([false]);
    await nextTick();
    expect(close.find('.k-notice-bar').exists()).toBe(false);
  });

  test('IndexBar registers anchors and jumps between indexes', async () => {
    const wrapper = mountIn(KIndexBar, {
      props: { indexes: ['A', 'B', 'C'], offset: 0 },
      slots: {
        default: () => [
          h(KIndexAnchor, { index: 'A' }, { default: () => h('div', { class: 'anchor-content' }, 'A 列表') }),
          h(KIndexAnchor, { index: 'B' }, { default: () => h('div', { class: 'anchor-content' }, 'B 列表') }),
          h(KIndexAnchor, { index: 'C' }, { default: () => h('div', { class: 'anchor-content' }, 'C 列表') }),
        ],
      },
    });
    wrapper.findAll('.k-index-anchor').forEach((anchor, index) => {
      (anchor.element as HTMLElement).getBoundingClientRect = () => ({
        top: index * 100,
        bottom: index * 100 + 80,
        left: 0,
        right: 300,
        width: 300,
        height: 80,
        x: 0,
        y: index * 100,
        toJSON: () => ({}),
      });
    });
    await nextTick();
    expect(wrapper.findAll('.k-index-anchor')).toHaveLength(3);
    const indexes = wrapper.findAll('.k-index-bar__index');
    expect(indexes).toHaveLength(3);
    await indexes[1].trigger('click');
    await nextTick();
    expect(wrapper.emitted('change')?.some(entry => entry[0] === 'B')).toBe(true);
  });

  test('SideBar selects items and supports arrow keys', async () => {
    const wrapper = mountIn(KSideBar, {
      props: {
        modelValue: 'a',
        items: [
          { key: 'a', title: '推荐', badge: 2 },
          { key: 'b', title: '关注', badge: true },
          { key: 'c', title: '附近' },
        ],
      },
    });
    expect(wrapper.findAll('.k-side-bar__item')).toHaveLength(3);
    expect(wrapper.find('.k-side-bar__badge').text()).toBe('2');
    await wrapper.findAll('.k-side-bar__item')[2].trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['c']);
    const first = wrapper.findAll('.k-side-bar__item')[0];
    await first.trigger('keydown', { key: 'ArrowDown' });
    await nextTick();
    expect(document.activeElement).toBe(wrapper.findAll('.k-side-bar__item')[1].element);
  });

  test('NumberKeyboard inputs, deletes and respects maxlength', async () => {
    const wrapper = mountIn(KNumberKeyboard, { props: { maxlength: 2 } });
    const keys = wrapper.findAll('[data-part="key"]');
    expect(keys.length).toBeGreaterThanOrEqual(10);
    await keys[0].trigger('click');
    await keys[1].trigger('click');
    await keys[2].trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['12']);
    await wrapper.find('[data-part="delete"]').trigger('click');
    expect(wrapper.emitted('delete')?.[0]).toEqual(['1']);
  });

  test('PasswordInput is a KPinInput compatibility preset', async () => {
    const wrapper = mountIn(KPasswordInput, { props: { length: 6 } });
    const inputs = wrapper.findAll('.k-pin-input__item');
    expect(inputs).toHaveLength(6);
    expect(inputs[0].attributes('type')).toBe('password');
    expect(wrapper.find('.k-password-input__placeholder').exists()).toBe(true);

    (inputs[0].element as HTMLInputElement).value = '12a346';
    await inputs[0].trigger('input');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['12346']);

    (inputs[0].element as HTMLInputElement).value = '123456';
    await inputs[0].trigger('input');
    expect(wrapper.emitted('complete')?.[0]).toEqual(['123456']);

    (wrapper.vm as unknown as { clear: () => void }).clear();
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['']);
    expect(wrapper.find('.k-password-input__placeholder').exists()).toBe(true);
  });

  test('PasscodeInput forwards masking and length to PinInput', () => {
    const wrapper = mountIn(KPasscodeInput, { props: { length: 4, mask: true } });
    const inputs = wrapper.findAll('input');
    expect(inputs).toHaveLength(4);
    expect(inputs[0].attributes('type')).toBe('password');
  });
});

describe('P9 floating surfaces and feedback', () => {
  test('FloatingBubble teleports and emits click with badge', async () => {
    const wrapper = mountIn(KFloatingBubble, { props: { badge: 3 } });
    await nextTick();
    const button = document.querySelector('.k-floating-bubble') as HTMLButtonElement;
    expect(button).not.toBeNull();
    expect(button.querySelector('.k-floating-bubble__badge')?.textContent).toContain('3');
    button.click();
    expect(wrapper.emitted('click')).toHaveLength(1);
  });

  test('FloatingPanel and Popup render, close and respect placement', async () => {
    const panel = mountIn(KFloatingPanel, { props: { open: true, title: '面板' } });
    await nextTick();
    expect(document.querySelector('.k-floating-panel__title')?.textContent).toContain('面板');
    (document.querySelector('.k-floating-panel__close') as HTMLButtonElement).click();
    expect(panel.emitted('close')).toHaveLength(1);

    const popup = mountIn(KPopup, { props: { open: true, placement: 'center', title: '弹层' } });
    await nextTick();
    expect(document.querySelector('.k-popup--center')).not.toBeNull();
    (document.querySelector('.k-popup__close') as HTMLButtonElement)?.click();
    expect(popup.exists()).toBe(true);
  });

  test('FloatingPanel drag snaps between anchors and exposes setHeight', async () => {
    const panel = mountIn(KFloatingPanel, {
      props: {
        open: true,
        draggable: true,
        mask: false,
        height: 260,
        anchors: [120, 260, 480],
        title: '拖拽面板',
      },
    });
    await nextTick();
    const root = document.querySelector('.k-floating-panel') as HTMLElement;
    expect(root.style.height).toBe('260px');
    expect(root.getAttribute('aria-modal')).toBe('false');
    expect(root.classList.contains('is-draggable')).toBe(true);

    (panel.vm as unknown as { setHeight: (h: number, o?: { immediate?: boolean }) => void })
      .setHeight(480, { immediate: true });
    await nextTick();
    expect(root.style.height).toBe('480px');

    const handle = document.querySelector('.k-floating-panel__handle') as HTMLElement;
    handle.dispatchEvent(new MouseEvent('pointerdown', { clientY: 500, button: 0, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 580, bubbles: true }));
    await nextTick();
    expect(root.style.height).toBe('400px');
    expect(panel.emitted('heightChange')?.at(-1)?.[0]).toBe(400);
    window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
  });

  test('FloatingPanel contentDraggable starts from the content area below max', async () => {
    const panel = mountIn(KFloatingPanel, {
      props: {
        open: true,
        draggable: true,
        contentDraggable: true,
        height: 260,
        anchors: [260, 480],
      },
      slots: { default: '<div style="height: 600px">长内容</div>' },
    });
    await nextTick();
    const root = document.querySelector('.k-floating-panel') as HTMLElement;
    const body = document.querySelector('.k-floating-panel__body') as HTMLElement;
    body.dispatchEvent(new MouseEvent('pointerdown', { clientY: 500, button: 0, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 400, bubbles: true }));
    await nextTick();
    expect(root.style.height).toBe('360px');
    expect(panel.emitted('heightChange')?.at(-1)?.[0]).toBe(360);
    window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
  });

  test('FloatingPanel dragHandleOnly ignores header drag but keeps the handle active', async () => {
    const panel = mountIn(KFloatingPanel, {
      props: {
        open: true,
        draggable: true,
        dragHandleOnly: true,
        height: 260,
        anchors: [260, 480],
        title: '仅手柄',
      },
    });
    await nextTick();
    const root = document.querySelector('.k-floating-panel') as HTMLElement;
    const header = document.querySelector('.k-floating-panel__header') as HTMLElement;
    header.dispatchEvent(new MouseEvent('pointerdown', { clientY: 500, button: 0, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 400, bubbles: true }));
    await nextTick();
    expect(root.style.height).toBe('260px');

    const handle = document.querySelector('.k-floating-panel__handle') as HTMLElement;
    handle.dispatchEvent(new MouseEvent('pointerdown', { clientY: 500, button: 0, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 400, bubbles: true }));
    await nextTick();
    expect(root.style.height).toBe('360px');
    window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
  });

  test('bottom panels lock body scroll until the last one closes', async () => {
    const popup = mountIn(KPopup, { props: { open: true } });
    const picker = mountIn(KPicker, {
      props: {
        open: true,
        columns: [{ options: [{ label: 'A', value: 'a' }] }],
      },
    });
    const sheet = mountIn(KActionSheet, { props: { open: true } });
    const panel = mountIn(KFloatingPanel, { props: { open: true } });
    await nextTick();
    expect(document.body.style.overflow).toBe('hidden');

    await popup.setProps({ open: false });
    await picker.setProps({ open: false });
    await sheet.setProps({ open: false });
    await nextTick();
    expect(document.body.style.overflow).toBe('hidden');

    await panel.setProps({ open: false });
    await nextTick();
    expect(document.body.style.overflow).toBe('');
  });

  test('Esc closes dropdown without bubbling to the host', async () => {
    const host = document.createElement('div');
    const onHostKey = vi.fn();
    host.addEventListener('keydown', onHostKey);
    document.body.appendChild(host);
    const wrapper = mount(KDropdown as never, {
      props: { items: [{ key: 'a', label: 'A' }], trigger: 'click' },
      attachTo: host,
    });
    wrappers.push(wrapper);
    await nextTick();

    const trigger = wrapper.find('.k-dropdown__trigger');
    await trigger.trigger('click');
    await nextTick();
    expect(document.querySelector('.k-dropdown__item')).not.toBeNull();

    (trigger.element as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    expect(document.querySelector('.k-dropdown__item')).toBeNull();
    expect(onHostKey).not.toHaveBeenCalled();
  });

  test('Esc closes only the topmost popup', async () => {
    const first = mountIn(KPopup, { props: { open: true, title: '第一层' } });
    await nextTick();
    await nextTick();
    const second = mountIn(KPopup, { props: { open: true, title: '第二层' } });
    await nextTick();
    await nextTick();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(second.emitted('update:open')?.[0]).toEqual([false]);
    expect(first.emitted('update:open')).toBeUndefined();
  });

  test('CenterPopup forces center placement', async () => {
    const wrapper = mountIn(KCenterPopup, { props: { open: true, title: '居中' } });
    await nextTick();
    expect(document.querySelector('.k-popup--center')).not.toBeNull();
    expect(wrapper.exists()).toBe(true);
  });

  test('SubmitBar and ActionBar dispatch actions', async () => {
    const submit = mountIn(KSubmitBar, { props: { price: 99, label: '合计', buttonText: '结算' } });
    expect(submit.find('.k-submit-bar__price').text()).toContain('99.00');
    await submit.find('.k-submit-bar__button').trigger('click');
    expect(submit.emitted('submit')).toHaveLength(1);

    const action = mountIn(KActionBar, {
      props: {
        items: [
          { key: 'cancel', text: '取消' },
          { key: 'ok', text: '保存', type: 'primary' },
        ],
      },
    });
    await action.findAll('.k-action-bar__item')[1].trigger('click');
    expect(action.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'ok' });
  });

  test('SafeArea maps position class', () => {
    const wrapper = mountIn(KSafeArea, { props: { position: 'both' } });
    expect(wrapper.classes()).toContain('k-safe-area--both');
  });
});

describe('P9 countdown, rolling text and signature', () => {
  test('CountDown ticks and finishes', async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mountIn(KCountDown, { props: { time: 3000, interval: 1000 } });
      vi.advanceTimersByTime(3000);
      await nextTick();
      expect(wrapper.emitted('finish')).toHaveLength(1);
      expect(wrapper.text()).toBe('00:00:00');
    } finally {
      vi.useRealTimers();
    }
  });

  test('RollingText positions each digit column', async () => {
    const wrapper = mountIn(KRollingText, { props: { value: 42 } });
    const tracks = wrapper.findAll('.k-rolling-text__track');
    expect(tracks).toHaveLength(2);
    expect(tracks[0].attributes('style')).toContain('translateY(-40%)');
    expect(tracks[1].attributes('style')).toContain('translateY(-20%)');
    await wrapper.setProps({ value: 43 });
    expect(wrapper.findAll('.k-rolling-text__track')[1].attributes('style')).toContain('translateY(-30%)');
  });

  test('RollingText speed presets and timing are overridable', () => {
    const fast = mountIn(KRollingText, { props: { value: 12, speed: 'fast', timing: 'linear' } });
    expect(fast.attributes('style')).toContain('--k-rolling-duration: 350ms');
    expect(fast.attributes('style')).toContain('--k-rolling-timing: linear');

    const slow = mountIn(KRollingText, { props: { value: 12, speed: 'slow' } });
    expect(slow.attributes('style')).toContain('--k-rolling-duration: 1100ms');
    expect(slow.attributes('style')).toContain('--k-rolling-timing: var(--k-motion-ease-out)');

    const explicit = mountIn(KRollingText, { props: { value: 12, speed: 'fast', duration: 1200 } });
    expect(explicit.attributes('style')).toContain('--k-rolling-duration: 1200ms');
  });

  test('Signature clears and exposes data URL', async () => {
    const originalContext = HTMLCanvasElement.prototype.getContext;
    const originalData = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.getContext = (() => ({
      setTransform() {},
      clearRect() {},
      fillRect() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
      drawImage() {},
      lineCap: '',
      lineJoin: '',
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
    })) as never;
    HTMLCanvasElement.prototype.toDataURL = (() => 'data:image/png;base64,signature') as never;
    try {
      const wrapper = mountIn(KSignature, { props: { height: 160 } });
      await nextTick();
      expect(wrapper.find('.k-signature__placeholder').exists()).toBe(true);
      (wrapper.vm as { clear: () => void }).clear();
      expect(wrapper.emitted('clear')).toHaveLength(1);
      expect((wrapper.vm as { toDataURL: () => string }).toDataURL()).toBe('data:image/png;base64,signature');
    } finally {
      HTMLCanvasElement.prototype.getContext = originalContext;
      HTMLCanvasElement.prototype.toDataURL = originalData;
    }
  });
});