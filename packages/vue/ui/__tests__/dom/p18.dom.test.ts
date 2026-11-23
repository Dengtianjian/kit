import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import KSelect from '../../components/Select/Select.vue';
import KDatePicker from '../../components/DatePicker/DatePicker.vue';
import KDateRangePicker from '../../components/DateRangePicker/DateRangePicker.vue';
import KAutoComplete from '../../components/AutoComplete/AutoComplete.vue';
import KTimePicker from '../../components/TimePicker/TimePicker.vue';
import KCascader from '../../components/Cascader/Cascader.vue';
import KTreeSelect from '../../components/TreeSelect/TreeSelect.vue';
import KMentions from '../../components/Mentions/Mentions.vue';
import KInputTags from '../../components/InputTags/InputTags.vue';
import KPinInput from '../../components/PinInput/PinInput.vue';
import KSearchBar from '../../components/SearchBar/SearchBar.vue';
import KForm from '../../components/Form/Form.vue';
import KFormItem from '../../components/Form/FormItem.vue';
import KInput from '../../components/Input/Input.vue';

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

describe('input family variant axis', () => {
  const cases = [
    ['KSelect', KSelect, { modelValue: null, options: [] }, 'k-select'],
    ['KDatePicker', KDatePicker, { modelValue: null }, 'k-datepicker'],
    ['KDateRangePicker', KDateRangePicker, { modelValue: null }, 'k-daterange'],
    ['KAutoComplete', KAutoComplete, { modelValue: '' }, 'k-autocomplete'],
    ['KTimePicker', KTimePicker, { modelValue: null }, 'k-timepicker'],
    ['KCascader', KCascader, { modelValue: null, options: [] }, 'k-cascader'],
    ['KTreeSelect', KTreeSelect, { modelValue: null, options: [] }, 'k-treeselect'],
    ['KMentions', KMentions, { modelValue: '' }, 'k-mentions'],
    ['KInputTags', KInputTags, { modelValue: [] }, 'k-input-tags'],
    ['KPinInput', KPinInput, { modelValue: '' }, 'k-pin-input'],
    ['KSearchBar', KSearchBar, { modelValue: '' }, 'k-search-bar'],
  ] as const;

  for (const [name, component, props, rootClass] of cases) {
    test(`${name} exposes the four variant classes`, () => {
      for (const variant of ['outlined', 'filled', 'borderless', 'underlined'] as const) {
        const wrapper = mountIn(component, { props: { ...props, variant } });
        expect(wrapper.find(`.${rootClass}--${variant}`).exists()).toBe(true);
      }
    });
  }

  test('KSearchBar keeps filled as the default variant', () => {
    const wrapper = mountIn(KSearchBar, { props: { modelValue: '' } });
    expect(wrapper.find('.k-search-bar--filled').exists()).toBe(true);
  });
});
describe('KForm variant cascade', () => {
  test('controls inherit form variant unless they set their own', () => {
    const wrapper = mountIn({
      setup: () => () => h(KForm, { variant: 'filled' }, () => [
        h(KFormItem, null, () => h(KInput, { modelValue: '' })),
        h(KFormItem, null, () => h(KSelect, { modelValue: null, options: [], variant: 'underlined' })),
      ]),
    });
    expect(wrapper.find('.k-input--filled').exists()).toBe(true);
    expect(wrapper.find('.k-select--underlined').exists()).toBe(true);
  });
});
