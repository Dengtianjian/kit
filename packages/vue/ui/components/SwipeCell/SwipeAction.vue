<template>
  <button
    data-part="root"
    type="button"
    class="k-swipe-action"
    :class="[classNames?.root, { 'is-disabled': disabled }]"
    :style="[rootStyle, styles?.root]"
    :disabled="disabled"
    @click="onClick"
  >
    <slot>{{ text }}</slot>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KSwipeAction' });

type SwipeActionPart = 'root';

interface KSwipeActionProps {
  text?: string;
  color?: string;
  disabled?: boolean;
  classNames?: Partial<Record<SwipeActionPart, string>>;
  styles?: Partial<Record<SwipeActionPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSwipeActionProps>(), {
  text: '',
  color: 'var(--k-color-error)',
  disabled: false,
});

const emit = defineEmits<{
  click: [event: MouseEvent];
}>();

const rootStyle = computed<CSSProperties>(() => ({ background: props.color }));

function onClick(event: MouseEvent) {
  if (props.disabled) return;
  emit('click', event);
}
</script>

<style>
.k-swipe-action {
  display: flex;
  width: var(--k-swipe-action-width, 72px);
  min-width: var(--k-swipe-action-width, 72px);
  height: 100%;
  align-items: center;
  justify-content: center;
  padding: 0 10px;
  border: none;
  background: var(--k-color-error);
  color: #fff;
  font-family: var(--k-font-family);
  font-size: var(--k-font-size-sm);
  font-weight: 500;
  cursor: pointer;
}
.k-swipe-action:hover:not(:disabled) {
  filter: brightness(1.05);
}
.k-swipe-action:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.6);
}
.k-swipe-action.is-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>