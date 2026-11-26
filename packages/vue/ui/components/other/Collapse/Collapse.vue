<template>
  <div
    data-part="root"
    class="k-collapse"
    :class="[
      `k-collapse--${size}`,
      {
        'is-bordered': bordered && !ghost,
        'is-ghost': ghost,
        'is-accordion': accordion,
      },
      classNames?.root,
    ]"
    :style="styles?.root"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, provide, ref, toRef, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { COLLAPSE_KEY } from './context';
import type { KCollapseKey } from './context';

defineOptions({ name: 'KCollapse' });

export type KCollapsePart = 'root';

type CollapsePart = KCollapsePart;

interface KCollapseProps {
  /** 受控展开项；不传走内部状态 */
  activeKey?: string | number | (string | number)[];
  defaultActiveKey?: string | number | (string | number)[];
  accordion?: boolean;
  bordered?: boolean;
  ghost?: boolean;
  size?: 'sm' | 'md' | 'lg';
  expandIconPosition?: 'start' | 'end';
  destroyOnHide?: boolean;
  classNames?: Partial<Record<CollapsePart, string>>;
  styles?: Partial<Record<CollapsePart, CSSProperties>>;
}

const props = withDefaults(defineProps<KCollapseProps>(), {
  activeKey: undefined,
  defaultActiveKey: undefined,
  accordion: false,
  bordered: true,
  ghost: false,
  size: 'md',
  expandIconPosition: 'start',
  destroyOnHide: false,
  classNames: undefined,
  styles: undefined,
});

const emit = defineEmits<{
  'update:activeKey': [value: string | number | (string | number)[] | null];
  change: [value: string | number | (string | number)[] | null];
}>();

const normalize = (value?: KCollapseKey | KCollapseKey[] | null): KCollapseKey[] => {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
};

const internal = ref<KCollapseKey[]>(
  props.accordion
    ? normalize(props.defaultActiveKey).slice(0, 1)
    : normalize(props.defaultActiveKey),
);
const activeKeys = computed(() => {
  if (props.activeKey !== undefined) {
    const keys = normalize(props.activeKey);
    return props.accordion ? keys.slice(0, 1) : keys;
  }
  return internal.value;
});

watch(
  () => props.accordion,
  value => {
    if (value && internal.value.length > 1) internal.value = internal.value.slice(0, 1);
  },
);

function commit(keys: KCollapseKey[]) {
  const next = props.accordion ? keys.slice(0, 1) : keys;
  if (props.activeKey === undefined) internal.value = next;
  const value = props.accordion ? next[0] ?? null : next;
  emit('update:activeKey', value);
  emit('change', value);
}

function toggle(key: KCollapseKey) {
  const current = activeKeys.value;
  if (props.accordion) {
    commit(current.includes(key) ? [] : [key]);
    return;
  }
  commit(current.includes(key) ? current.filter(item => item !== key) : [...current, key]);
}

provide(COLLAPSE_KEY, {
  activeKeys,
  accordion: toRef(props, 'accordion'),
  bordered: toRef(props, 'bordered'),
  ghost: toRef(props, 'ghost'),
  size: toRef(props, 'size'),
  iconPosition: toRef(props, 'expandIconPosition'),
  destroyOnHide: toRef(props, 'destroyOnHide'),
  toggle,
});
</script>

<style>
.k-collapse {
  --k-collapse-border: var(--k-color-border-secondary);
  --k-collapse-header-height: 48px;
  --k-collapse-padding-x: 16px;
  --k-collapse-font-size: var(--k-font-size);

  border-radius: var(--k-border-radius);
  overflow: hidden;
}
.k-collapse--sm {
  --k-collapse-header-height: 40px;
  --k-collapse-padding-x: 12px;
  --k-collapse-font-size: var(--k-font-size-sm);
}
.k-collapse--lg {
  --k-collapse-header-height: 56px;
  --k-collapse-padding-x: 20px;
  --k-collapse-font-size: var(--k-font-size-lg);
}
.k-collapse.is-bordered {
  border: 1px solid var(--k-collapse-border);
  background: var(--k-color-bg-container);
}
.k-collapse.is-bordered .k-collapse-item + .k-collapse-item {
  border-top: 1px solid var(--k-collapse-border);
}
.k-collapse.is-ghost {
  background: transparent;
}
</style>