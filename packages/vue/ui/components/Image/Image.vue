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
    <div
      data-part="cover"
      class="k-image__cover"
      :class="classNames?.cover"
      :style="styles?.cover"
    >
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
            <path d="M3 15l5-5 4 4 3-3 6 6" />
            <circle cx="9" cy="9" r="1.2" />
          </svg>
          <span v-if="fallback">{{ fallback }}</span>
        </slot>
      </div>
      <div
        v-if="previewEnabled"
        data-part="mask"
        class="k-image__mask"
        :class="classNames?.mask"
        :style="styles?.mask"
        aria-hidden="true"
      >
        <slot name="mask">
          <svg viewBox="0 0 24 24" width="1.25em" height="1.25em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <span>{{ previewText }}</span>
        </slot>
      </div>
    </div>

    <KPreview
      v-model:open="previewOpen"
      :items="previewItems"
      :thumbnails="false"
      @close="onPreviewClose"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import KPreview from '../Preview/Preview.vue';

defineOptions({ name: 'KImage' });

export type KImageShape = 'square' | 'rounded' | 'circle';
type ImagePart = 'root' | 'cover' | 'image' | 'placeholder' | 'error' | 'mask';

interface KImageProps {
  src: string;
  alt?: string;
  width?: string | number;
  height?: string | number;
  fit?: CSSProperties['objectFit'];
  shape?: KImageShape;
  radius?: string | number;
  ratio?: number;
  preview?: boolean;
  previewSrc?: string;
  previewText?: string;
  placeholder?: string;
  fallback?: string;
  lazy?: boolean;
  disabled?: boolean;
  classNames?: Partial<Record<ImagePart, string>>;
  styles?: Partial<Record<ImagePart, CSSProperties>>;
}

const props = withDefaults(defineProps<KImageProps>(), {
  alt: '',
  width: undefined,
  height: undefined,
  fit: 'cover',
  shape: 'square',
  radius: undefined,
  ratio: undefined,
  preview: false,
  previewSrc: undefined,
  previewText: '预览',
  placeholder: undefined,
  fallback: undefined,
  lazy: false,
  disabled: false,
  classNames: undefined,
  styles: undefined,
});

const emit = defineEmits<{
  load: [event: Event];
  error: [event: Event];
  click: [event: MouseEvent];
  'preview-open': [];
  'preview-close': [];
}>();

const loading = ref(true);
const errored = ref(false);
const previewOpen = ref(false);
const previewEnabled = computed(() => props.preview && Boolean(props.src));

const previewItems = computed(() => [
  { src: props.previewSrc || props.src, alt: props.alt, name: props.alt || '图片预览' },
]);

function toCss(value: string | number | undefined) {
  if (value === undefined || value === '') return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

const rootStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {};
  const width = toCss(props.width);
  const height = toCss(props.height);
  if (width) style.width = width;
  if (height) style.height = height;
  if (props.radius !== undefined) (style as Record<string, string>)['--k-image-radius'] = toCss(props.radius) as string;
  if (props.ratio) style.aspectRatio = String(props.ratio);
  return style;
});

watch(
  () => props.src,
  () => {
    loading.value = true;
    errored.value = false;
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
  if (!previewEnabled.value || props.disabled) return;
  previewOpen.value = true;
  emit('preview-open');
}

function onPreviewClose() {
  emit('preview-close');
}

function onRootClick(event: MouseEvent) {
  emit('click', event);
  if (previewEnabled.value) openPreview();
}

function onKeydown(event: KeyboardEvent) {
  if (!previewEnabled.value || props.disabled) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openPreview();
  }
}
</script>

<style>
.k-image {
  --k-image-radius: var(--k-border-radius);
  --k-image-bg: var(--k-color-fill-secondary);
  --k-image-placeholder-bg: var(--k-color-fill-secondary);

  position: relative;
  display: block;
  overflow: hidden;
  border-radius: var(--k-image-radius);
  background: var(--k-image-bg);
  min-width: 0;
}
.k-image--circle { --k-image-radius: var(--k-border-radius-full); }
.k-image--square { --k-image-radius: 0; }
.k-image__cover {
  position: relative;
  width: 100%;
  height: 100%;
}
.k-image__img {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 1;
  transition: opacity var(--k-motion-duration-mid) var(--k-motion-ease-out);
}
.k-image__img.is-hidden {
  opacity: 0;
}
.k-image__placeholder,
.k-image__error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  text-align: center;
}
.k-image__placeholder {
  background: var(--k-image-placeholder-bg);
}
.k-image__placeholder-text {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-image__spinner {
  width: 1.5em;
  height: 1.5em;
  border: 2px solid var(--k-color-border-secondary);
  border-top-color: var(--k-color-primary);
  border-radius: 50%;
  animation: k-image-spin 0.8s linear infinite;
}
.k-image__error {
  background: var(--k-color-fill-quaternary);
}
.k-image__mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: var(--k-color-bg-mask);
  color: var(--k-color-text-light-solid);
  font-size: var(--k-font-size-sm);
  opacity: 0;
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-image.is-previewable {
  cursor: pointer;
}
.k-image.is-previewable:hover .k-image__mask,
.k-image.is-previewable:focus-visible .k-image__mask {
  opacity: 1;
}
.k-image.is-previewable:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
.k-image.is-error .k-image__mask {
  display: none;
}
@keyframes k-image-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .k-image__img,
  .k-image__mask {
    transition: none;
  }
  .k-image__spinner {
    animation: none;
  }
}
</style>
