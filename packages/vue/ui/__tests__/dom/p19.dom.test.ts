import { afterEach, describe, expect, test } from 'vitest';
import { h, nextTick } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import KModal from '../../components/feedback/Modal/Modal.vue';
import KButton from '../../components/general/Button/Button.vue';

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

const slots = {
  trigger: () => h(KButton, null, () => 'open'),
  default: () => 'body',
};

async function openModal(wrapper: ReturnType<typeof mountIn>) {
  await wrapper.find('.k-modal__trigger').trigger('click');
  await nextTick();
}

function clickClose() {
  const btn = document.querySelector<HTMLElement>('.k-modal__close');
  btn?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

describe('KModal beforeClose guard', () => {
  test('async false keeps the modal open and emits no close', async () => {
    const wrapper = mountIn(KModal, {
      props: { title: 'T', beforeClose: () => Promise.resolve(false) },
      slots,
    });
    await openModal(wrapper);
    expect(document.querySelector('.k-modal')).toBeTruthy();

    clickClose();
    await flushPromises();
    await nextTick();

    expect(document.querySelector('.k-modal')).toBeTruthy();
    expect(wrapper.emitted('close')).toBeFalsy();
  });

  test('async true allows close after the promise resolves', async () => {
    const wrapper = mountIn(KModal, {
      props: { title: 'T', beforeClose: () => Promise.resolve(true) },
      slots,
    });
    await openModal(wrapper);
    clickClose();
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });

  test('sync false blocks close', async () => {
    const wrapper = mountIn(KModal, {
      props: { title: 'T', beforeClose: () => false },
      slots,
    });
    await openModal(wrapper);
    clickClose();
    await flushPromises();
    expect(wrapper.emitted('close')).toBeFalsy();
  });
});