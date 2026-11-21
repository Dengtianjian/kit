<template>
  <div
    data-part="root"
    class="k-image"
    :class="[
      `k-image--${shape}`,
      { 'is-previewable': previewEnabled, 'is-error': errored, 'is-loading': loading && !errored },
      classNames?.root,
    ]"
    :style="[rootStyle, styles?.root]"
    :role="previewEnabled ? 'button' : undefined"
    :tabindex="previewEnabled && !disabled ? 0 : undefined"
    :aria-label="previewEnabled ? `预览 ${alt || '图片'}` : undefined"
    @click="onRootClick"
    @keydown="onKeydown"
  >
    <div data-part="cover" class="k-image__cover" :class="classNames?.cover" :style="styles?.cover">
      <img
        v-if="!errored"
        data-part="image"
        class="k-image__img"
        :class="[classNames?.image, { 'is-hidden': loading }]"
        :style="[{ objectFit: fit }, styles?.image]"
        :src="src"
        :alt="alt ?? ''"
        :loading="lazy ? 'lazy' : 'eager'"
        :decoding="lazy ? 'async' : 'auto'"
        draggable="false"
        @load="onLoad"
        @error="onError"
      />
      <div
        v-if="loading && !errored"
        data-part="placeholder"
        class="k-image__placeholder"
        :class="classNames?.placeholder"
        :style="styles?.placeholder"
        aria-hidden="true"
      >
        <slot name="placeholder">
          <span v-if="placeholder" class="k-image__placeholder-text">{{ placeholder }}</span>
          <span v-else class="k-image__spinner" />
        </slot>
      </div>
      <div
        v-if="errored"
        data-part="error"
        class="k-image__error"
        :class="classNames?.error"
        :style="styles?.error"
        role="img"
        :aria-label="`${alt || '图片'}加载失败`"
      >
        <slot name="error">
          <svg viewBox="0 0 24 24" width="1.5em" height="1.5em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M3 16l5-5 4 4 3-3 6 6M8.5 9h.01" />
          </svg>
          <span>{{ fallback || '图片加载失败' }}</span>
        </slot>
      </div>
    </div>

    <KPreview
      v-model:open="previewOpen"
      v-model:current="previewCurrent"
      :items="previewItems"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import KPreview from '../Preview/Preview.vue';

defineOptions({ name: 'KImage' });

export type KImageShape = 'square' | 'rounded' | 'circle';
type ImagePart = 'root' | 'cover' | 'image' | 'placeholder' | 'error';

interface KImagePreviewItem {
  src: string;
  name?: string;
  type?: string;
  [key: string]: unknown;
}

interface KImageProps {
  src: string;
  alt?: string;
  fallback?: string;
  placeholder?: string;
  lazy?: boolean;
  preview?: boolean;
  previewItems?: KImagePreviewItem[];
  previewCurrent?: number;
  shape?: KImageShape;
  fit?: CSSProperties['objectFit'];
  width?: string | number;
  height?: string | number;
  disabled?: boolean;
  classNames?: Partial<Record<ImagePart, string>>;
  styles?: Partial<Record<ImagePart, CSSProperties>>;
}

const props = withDefaults(defineProps<KImageProps>(), {
  alt: undefined,
  fallback: undefined,
  placeholder: undefined,
  lazy: false,
  preview: false,
  previewItems: undefined,
  previewCurrent: 0,
  shape: 'rounded',
  fit: 'cover',
  width: undefined,
  height: undefined,
  disabled: false,
});

const emit = defineEmits<{
  load: [event: Event];
  error: [event: Event];
  click: [event: MouseEvent | KeyboardEvent];
  previewChange: [index: number, item: KImagePreviewItem];
  previewClose: [];
}>();

const loading = ref(true);
const errored = ref(false);
const previewOpen = ref(false);
const previewCurrent = ref(props.previewCurrent);

const previewEnabled = computed(() => props.preview && !props.disabled && !errored.value);
const previewItems = computed<KImagePreviewItem[]>(() => {
  if (props.previewItems?.length) return props.previewItems;
  return [{ src: props.src, name: props.alt }];
});

const rootStyle = computed<CSSProperties>(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  ...(props.styles?.root ?? {}),
}));

watch(
  () => props.src,
  () => {
    loading.value = true;
    errored.value = false;
  },
);

watch(
  () => props.previewCurrent,
  value => {
    previewCurrent.value = value;
  },
);

function onLoad(event: Event) {
  loading.value = false;
  errored.value = false;
  emit('load', event);
}

function onError(event: Event) {
  loading.value = false;
  errored.value = true;
  emit('error', event);
}

function openPreview() {
  if (!previewEnabled.value) return;
  previewOpen.value = true;
}

function onRootClick(event: MouseEvent) {
  emit('click', event);
  openPreview();
}

function onKeydown(event: KeyboardEvent) {
  if (!previewEnabled.value) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  emit('click', event);
  openPreview();
}

watch(previewOpen, open => {
  if (!open) emit('previewClose');
});

watch(previewCurrent, (index, previous) => {
  if (index === previous) return;
  const item = previewItems.value[index];
  if (item) emit('previewChange', index, item);
});
</script>

<style>
.k-image {
  --k-image-radius: var(--k-border-radius);

  position: relative;
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  border-radius: var(--k-image-radius);
  line-height: 0;
  vertical-align: middle;
}
.k-image--square { border-radius: 0; }
.k-image--circle { border-radius: 50%; }
.k-image--circle .k-image__cover { aspect-ratio: 1; }
.k-image__cover {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  background: var(--k-color-fill-tertiary);
}
.k-image__img {
  display: block;
  width: 100%;
  height: 100%;
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-image__img.is-hidden {
  opacity: 0;
}
.k-image__placeholder,
.k-image__error {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--k-color-text-tertiary);
  font-family: var(--k-font-family);
  font-size: var(--k-font-size-sm);
  line-height: 1.5;
  text-align: center;
}
.k-image__placeholder {
  background: var(--k-color-fill-tertiary);
}
.k-image__error {
  flex-direction: column;
  padding: 12px;
}
.k-image__spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--k-color-border-secondary);
  border-top-color: var(--k-color-primary);
  border-radius: 50%;
  animation: k-image-spin 0.8s linear infinite;
}
.k-image.is-previewable {
  cursor: zoom-in;
  outline: none;
}
.k-image.is-previewable:focus-visible {
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
@keyframes k-image-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .k-image__spinner { animation: none; }
}
</style>