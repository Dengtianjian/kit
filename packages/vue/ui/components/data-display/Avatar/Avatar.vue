<template>
  <span
    v-bind="rootAttrs"
    class="k-avatar"
    :class="[
      resolvedSize !== undefined && typeof resolvedSize === 'number' ? 'k-avatar--custom' : `k-avatar--${resolvedSize}`,
      `k-avatar--${resolvedShape}`,
      { 'is-bordered': resolvedBordered, 'is-image': showImage },
      classNames?.root,
    ]"
    :style="[sizeStyle, colorStyle, styles?.root]"
    :aria-label="alt || text || undefined"
  >
    <img
      v-if="showImage"
      data-part="image"
      class="k-avatar__image"
      :class="classNames?.image"
      :style="[{ objectFit: fit }, styles?.image]"
      :src="src"
      :srcset="srcset"
      :alt="alt ?? ''"
      @load="onLoad"
      @error="onError"
    />
    <span
      v-else
      data-part="fallback"
      class="k-avatar__fallback"
      :class="classNames?.fallback"
      :style="styles?.fallback"
      aria-hidden="true"
    >
      <span v-if="slots.icon || icon" data-part="icon" class="k-avatar__icon" :class="classNames?.icon" :style="styles?.icon">
        <slot name="icon"><component :is="icon" v-if="icon" /></slot>
      </span>
      <slot v-else-if="slots.default" />
      <slot v-else-if="slots.fallback" name="fallback" />
      <span v-else-if="displayText" data-part="text" class="k-avatar__text" :class="classNames?.text" :style="styles?.text">
        {{ displayText }}
      </span>
      <svg
        v-else
        viewBox="0 0 24 24"
        width="1em"
        height="1em"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, inject, ref, unref, useSlots, watch } from 'vue';
import type { CSSProperties, Component } from 'vue';
import { AVATAR_GROUP_KEY } from './context';

defineOptions({ name: 'KAvatar' });

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | number;
type AvatarShape = 'circle' | 'square';
type AvatarPart = 'root' | 'image' | 'fallback' | 'text' | 'icon';

interface AvatarProps {
  src?: string;
  srcset?: string;
  alt?: string;
  icon?: Component;
  text?: string;
  size?: AvatarSize;
  shape?: AvatarShape;
  fit?: CSSProperties['objectFit'];
  color?: string;
  bordered?: boolean;
  classNames?: Partial<Record<AvatarPart, string>>;
  styles?: Partial<Record<AvatarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<AvatarProps>(), {
  src: undefined,
  srcset: undefined,
  alt: undefined,
  icon: undefined,
  text: undefined,
  size: undefined,
  shape: undefined,
  fit: 'cover',
  color: undefined,
  bordered: undefined,
  classNames: undefined,
  styles: undefined,
});

const emit = defineEmits<{ load: [event: Event]; error: [event: Event] }>();
const slots = useSlots();
const group = inject(AVATAR_GROUP_KEY, undefined);
const rootAttrs = { 'data-part': 'root' };

const failed = ref(false);
watch(
  () => props.src,
  () => {
    failed.value = false;
  },
);

const resolvedSize = computed(() => props.size ?? unref(group?.size) ?? 'md');
const resolvedShape = computed(() => props.shape ?? unref(group?.shape) ?? 'circle');
const resolvedBordered = computed(() => props.bordered ?? unref(group?.bordered) ?? false);
const showImage = computed(() => Boolean(props.src) && !failed.value);
const displayText = computed(() => {
  if (props.text) return props.text;
  if (!props.alt) return '';
  return Array.from(props.alt.trim())[0] ?? '';
});
const sizeStyle = computed<CSSProperties | undefined>(() =>
  typeof resolvedSize.value === 'number'
    ? ({ '--k-avatar-size': `${resolvedSize.value}px` } as CSSProperties)
    : undefined,
);
const colorStyle = computed<CSSProperties | undefined>(() =>
  props.color
    ? ({
        '--k-avatar-bg': props.color,
        '--k-avatar-color': 'var(--k-color-text-light-solid)',
      } as CSSProperties)
    : undefined,
);

function onLoad(event: Event) {
  failed.value = false;
  emit('load', event);
}
function onError(event: Event) {
  failed.value = true;
  emit('error', event);
}
</script>

<style>
.k-avatar {
  --k-avatar-size: 36px;
  --k-avatar-bg: var(--k-color-fill-secondary);
  --k-avatar-color: var(--k-color-text-secondary);
  --k-avatar-radius: var(--k-border-radius-full);
  --k-avatar-font-size: calc(var(--k-avatar-size) * 0.4);

  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--k-avatar-size);
  height: var(--k-avatar-size);
  border-radius: var(--k-avatar-radius);
  background: var(--k-avatar-bg);
  color: var(--k-avatar-color);
  font-size: var(--k-avatar-font-size);
  font-weight: var(--k-font-weight-strong);
  line-height: 1;
  vertical-align: middle;
  overflow: hidden;
  user-select: none;
}
.k-avatar--xs {
  --k-avatar-size: 24px;
}
.k-avatar--sm {
  --k-avatar-size: 28px;
}
.k-avatar--md {
  --k-avatar-size: 36px;
}
.k-avatar--lg {
  --k-avatar-size: 48px;
}
.k-avatar--square {
  --k-avatar-radius: var(--k-border-radius);
}
.k-avatar.is-bordered {
  box-shadow: 0 0 0 2px var(--k-color-bg-container);
}
.k-avatar__image {
  width: 100%;
  height: 100%;
  display: block;
}
.k-avatar__fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
}
.k-avatar__icon {
  display: inline-flex;
  font-size: 1.1em;
}
.k-avatar__text {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transform: scale(0.9);
}
</style>